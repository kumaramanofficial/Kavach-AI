import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { inspectArtifacts } from './src/lib/forensics.ts';
import type {
  AnalysisInput,
  ChannelType,
  FollowUpMessage,
  ScamAssessment,
  WebSource,
} from './src/types/scam.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; code?: number; message?: string };
  const rawMessage = errObj?.message || String(error);
  const statusCode = errObj?.status || errObj?.code;

  if (
    statusCode === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('GEMINI_API_KEY is not configured')
  ) {
    return {
      status: 401,
      message:
        'Unable to authenticate with the AI analysis service. Please verify that a valid API key is configured in Settings > Secrets.',
    };
  }
  if (statusCode === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'The AI analysis service is temporarily rate-limited. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Analysis could not be completed right now. Please try again in a few moments.',
  };
}

async function runWebVerification(
  ai: GoogleGenAI,
  input: AnalysisInput,
  extractedDomains: string[],
  extractedPhones: string[]
): Promise<{ summary: string; sources: WebSource[] }> {
  const snippet = input.content.slice(0, 600);
  const queryParts = [
    extractedDomains.length > 0 ? `Domains/URLs to check: ${extractedDomains.join(', ')}` : '',
    input.url ? `Explicit URL: ${input.url}` : '',
    input.sender ? `Sender: ${input.sender}` : '',
    extractedPhones.length > 0 ? `Phone numbers: ${extractedPhones.join(', ')}` : '',
    snippet ? `Message excerpt: "${snippet}"` : '',
  ].filter(Boolean);

  if (queryParts.length === 0) {
    return { summary: '', sources: [] };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `You are a threat-intelligence researcher verifying whether a suspicious message, website, offer, or sender is linked to known scams or impersonates an official brand.
Use Google Search to check:
1. Whether any listed domains or URLs are official websites of the referenced brand or reported scam/phishing domains.
2. What the real official domain / support channel is for any organization mentioned.
3. Whether the wording, offer, or phone number matches a widely reported scam campaign.

Evidence to verify:
${queryParts.join('\n')}

Respond in 3-5 concise, factual bullet points citing what you found. Do not speculate beyond what search results confirm.`,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const summary = (response.text ?? '').trim();
    const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const seen = new Set<string>();
    const sources: WebSource[] = [];

    for (const chunk of rawChunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        sources.push({
          title: title || uri,
          uri,
        });
      }
    }

    return { summary, sources: sources.slice(0, 6) };
  } catch (err) {
    console.warn('[Kavach AI] Web verification skipped due to lookup error:', err);
    return { summary: '', sources: [] };
  }
}

const ASSESSMENT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Must be one of: likely_scam, suspicious, likely_safe',
    },
    riskScore: {
      type: Type.INTEGER,
      description: 'Integer from 0 (completely benign) to 100 (confirmed active scam).',
    },
    confidence: {
      type: Type.STRING,
      description: 'Must be one of: high, medium, low',
    },
    detectedChannel: {
      type: Type.STRING,
      description: 'Must be one of: email, sms, website, offer, social',
    },
    scamCategory: {
      type: Type.STRING,
      description:
        'Concise plain-English category such as "SMS Delivery Smishing", "Credential Phishing Email", "Fraudulent Online Storefront", "Advance-Fee / Fake Offer", "Executive Impersonation / Social Engineering", or "Legitimate Routine Communication".',
    },
    headlineSummary: {
      type: Type.STRING,
      description:
        'Clear 1-2 sentence plain-English explanation of what this content is doing and why it received this risk rating.',
    },
    impersonatedEntity: {
      type: Type.STRING,
      description:
        'Name of the brand, institution, government agency, or person being impersonated, or "None detected" if not impersonating anyone.',
    },
    officialChannel: {
      type: Type.STRING,
      description:
        'Safe way to independently verify with the real organization (e.g., official website URL typed manually or calling the number on the back of a card). Leave empty if not applicable.',
    },
    highlightedSegments: {
      type: Type.ARRAY,
      description:
        'Exact verbatim substrings copied directly from the user-submitted text that show red flags or manipulation tactics. Only include exact quotes that actually appear verbatim in the submitted text.',
      items: {
        type: Type.OBJECT,
        properties: {
          quote: {
            type: Type.STRING,
            description: 'Exact verbatim substring from the submitted text (5 to 120 characters).',
          },
          tactic: {
            type: Type.STRING,
            description: 'Short label for the tactic (e.g., "Artificial urgency", "Lookalike link", "Unusual payment method").',
          },
          severity: {
            type: Type.STRING,
            description: 'Must be one of: high, medium, low',
          },
          explanation: {
            type: Type.STRING,
            description: 'Plain-language reason why this exact phrase is risky.',
          },
        },
        required: ['quote', 'tactic', 'severity', 'explanation'],
      },
    },
    riskSignals: {
      type: Type.ARRAY,
      description: 'Ordered list of concrete reasons why this content appears risky (most critical first). Empty array if completely safe.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description: 'Must be one of: urgency, identity, technical, financial, psychology, offer',
          },
          severity: {
            type: Type.STRING,
            description: 'Must be one of: high, medium, low',
          },
          explanation: { type: Type.STRING },
          evidence: {
            type: Type.STRING,
            description: 'Specific detail from the message, URL, sender, or image supporting this finding.',
          },
        },
        required: ['title', 'category', 'severity', 'explanation', 'evidence'],
      },
    },
    reassuringSignals: {
      type: Type.ARRAY,
      description:
        'Objective factors that lower risk or appear consistent with legitimate communication. Always include balanced observations when present.',
      items: { type: Type.STRING },
    },
    psychologicalTactics: {
      type: Type.ARRAY,
      description: 'Social-engineering or behavioral manipulation levers detected in the content.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['name', 'description'],
      },
    },
    actionPlan: {
      type: Type.ARRAY,
      description: '3 to 6 concrete, ordered, actionable steps the user should take right now.',
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            description: 'Must be one of: immediate, recommended, preventive',
          },
          rationale: { type: Type.STRING },
        },
        required: ['step', 'priority', 'rationale'],
      },
    },
    ifAlreadyInteracted: {
      type: Type.ARRAY,
      description: '2 to 3 specific recovery checklists tailored to this threat if the user already clicked, replied, entered info, or paid.',
      items: {
        type: Type.OBJECT,
        properties: {
          scenario: { type: Type.STRING },
          actions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['scenario', 'actions'],
      },
    },
    shouldReply: {
      type: Type.BOOLEAN,
      description: 'False for phishing/scams where replying confirms an active target; true only if safe/legitimate or a cautious out-of-band check is warranted.',
    },
    replyGuidance: {
      type: Type.STRING,
      description: 'Direct advice on whether to ignore, block, report, or verify through another channel.',
    },
    safeReplyTemplate: {
      type: Type.STRING,
      description:
        'If cautious verification or a polite boundary message makes sense (for example, an unverified coworker request or marketplace buyer), provide a short copy-pasteable message; otherwise return an empty string.',
    },
  },
  required: [
    'verdict',
    'riskScore',
    'confidence',
    'detectedChannel',
    'scamCategory',
    'headlineSummary',
    'impersonatedEntity',
    'officialChannel',
    'highlightedSegments',
    'riskSignals',
    'reassuringSignals',
    'psychologicalTactics',
    'actionPlan',
    'ifAlreadyInteracted',
    'shouldReply',
    'replyGuidance',
    'safeReplyTemplate',
  ],
};

function sanitizeVerdict(value: unknown, riskScore: number): 'likely_scam' | 'suspicious' | 'likely_safe' {
  if (value === 'likely_scam' || value === 'suspicious' || value === 'likely_safe') {
    return value;
  }
  if (riskScore >= 65) return 'likely_scam';
  if (riskScore >= 30) return 'suspicious';
  return 'likely_safe';
}

function sanitizeChannel(value: unknown, fallback: ChannelType): Exclude<ChannelType, 'auto'> {
  if (
    value === 'email' ||
    value === 'sms' ||
    value === 'website' ||
    value === 'offer' ||
    value === 'social'
  ) {
    return value;
  }
  return fallback === 'auto' ? 'email' : fallback;
}

const app = express();
app.use(express.json({ limit: '12mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const body = req.body as Partial<AnalysisInput>;
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    const sender = typeof body.sender === 'string' ? body.sender.trim() : '';
    const context = typeof body.context === 'string' ? body.context.trim() : '';
    const channel: ChannelType =
      body.channel === 'email' ||
      body.channel === 'sms' ||
      body.channel === 'website' ||
      body.channel === 'offer' ||
      body.channel === 'social'
        ? body.channel
        : 'auto';
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : undefined;
    const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType : undefined;
    const useWebVerification = body.useWebVerification !== false;

    if (!content && !url && !imageBase64) {
      res.status(400).json({
        error: 'Please paste a message, enter a website URL, or upload a screenshot to analyze.',
      });
      return;
    }

    const ai = createGeminiClient();
    const artifacts = inspectArtifacts(content, url, sender);

    const extractedDomains = artifacts.urls.map((u) => u.hostname);
    const shouldVerifyWeb =
      useWebVerification &&
      (extractedDomains.length > 0 ||
        Boolean(url) ||
        Boolean(sender) ||
        artifacts.phones.length > 0 ||
        content.length >= 25);

    const webIntel = shouldVerifyWeb
      ? await runWebVerification(
          ai,
          {
            channel,
            content,
            url,
            sender,
            context,
            useWebVerification,
          },
          extractedDomains,
          artifacts.phones
        )
      : { summary: '', sources: [] };

    const promptText = `Analyze the following submitted content for digital scam, phishing, fraud, or social-engineering risk.

Submission Metadata:
- Selected Channel: ${channel}
- Explicit Website / Link Provided: ${url || 'None'}
- Claimed Sender / Handle / Phone: ${sender || 'None'}
- Additional User Context: ${context || 'None'}
- Screenshot Attached: ${imageBase64 ? 'Yes (inspect all visible text, URLs, sender addresses, branding flaws, QR codes, and UI anomalies in the image)' : 'No'}

Submitted Text Content:
"""
${content || '(No text pasted; evaluate based on URL, sender, and/or attached screenshot.)'}
"""

Automated Structural Forensics:
- Extracted URLs: ${
      artifacts.urls.length > 0
        ? JSON.stringify(artifacts.urls, null, 2)
        : 'None detected in text'
    }
- Extracted Emails: ${artifacts.emails.length > 0 ? artifacts.emails.join(', ') : 'None'}
- Extracted Phone Numbers: ${artifacts.phones.length > 0 ? artifacts.phones.join(', ') : 'None'}
- Sender Structural Flags: ${
      artifacts.senderFlags.length > 0 ? artifacts.senderFlags.join(' | ') : 'None'
    }

${
  webIntel.summary
    ? `Live Web Verification Notes:\n${webIntel.summary}`
    : 'Live Web Verification Notes: Not run or no external references found.'
}

Assessment Guidelines:
1. Be calibrated and objective. Do NOT cry wolf on benign, routine, legitimate messages (e.g., standard appointment reminders, official domain notifications with no credential harvest or unusual payment ask). Give genuinely safe messages a low riskScore (0-24) and verdict "likely_safe", explaining the reassuring signals clearly.
2. When clear red flags exist (lookalike domains, credential harvesting, artificial urgency, gift cards/crypto/wire requests, remote access apps, romance/investment grooming, unrealistic prizes, moving off-platform), calibrate riskScore accurately:
   - 0-24: likely_safe
   - 25-64: suspicious (ambiguous, missing verification, or moderate risk)
   - 65-100: likely_scam (clear deceptive indicators or active fraud pattern)
3. For highlightedSegments, ONLY include exact verbatim substrings that appear inside the Submitted Text Content above so the interface can highlight them accurately.
4. Keep explanations calm, respectful, empowering, and jargon-free so any non-technical person understands WHY the content is risky and EXACTLY what to do next.
5. Tailor actionPlan and ifAlreadyInteracted specifically to the channel and threat type detected (do not give generic boilerplate unrelated to the submission).`;

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (imageBase64 && imageMimeType) {
      parts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBase64,
        },
      });
    }
    parts.push({ text: promptText });

    const runSynthesis = () =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'You are a senior digital safety and anti-fraud analyst. You assess messages, emails, websites, offers, and screenshots for phishing, scams, and social engineering with precision, calibration, and calm actionable guidance.',
          responseMimeType: 'application/json',
          responseSchema: ASSESSMENT_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

    let response;
    try {
      response = await runSynthesis();
    } catch (firstErr) {
      const code = (firstErr as { status?: number; code?: number })?.status;
      if (code === 429 || code === 503) {
        await new Promise((r) => setTimeout(r, 1200));
        response = await runSynthesis();
      } else {
        throw firstErr;
      }
    }

    const rawJson = (response.text ?? '').trim();
    if (!rawJson) {
      throw new Error('Model returned an empty analysis response.');
    }

    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const riskScore = Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.riskScore) || 0))
    );
    const verdict = sanitizeVerdict(parsed.verdict, riskScore);
    const confidence =
      parsed.confidence === 'high' || parsed.confidence === 'medium' || parsed.confidence === 'low'
        ? parsed.confidence
        : 'medium';

    // Filter highlightedSegments to only quotes that genuinely exist in the text
    const rawSegments = Array.isArray(parsed.highlightedSegments)
      ? (parsed.highlightedSegments as ScamAssessment['highlightedSegments'])
      : [];
    const verifiedSegments = content
      ? rawSegments.filter(
          (seg) =>
            seg &&
            typeof seg.quote === 'string' &&
            seg.quote.trim().length >= 3 &&
            content.toLowerCase().includes(seg.quote.trim().toLowerCase())
        )
      : [];

    const assessment: ScamAssessment = {
      verdict,
      riskScore,
      confidence,
      detectedChannel: sanitizeChannel(parsed.detectedChannel, channel),
      scamCategory: String(parsed.scamCategory || 'Digital Safety Assessment'),
      headlineSummary: String(parsed.headlineSummary || ''),
      impersonatedEntity: String(parsed.impersonatedEntity || 'None detected'),
      officialChannel: String(parsed.officialChannel || ''),
      highlightedSegments: verifiedSegments,
      riskSignals: Array.isArray(parsed.riskSignals)
        ? (parsed.riskSignals as ScamAssessment['riskSignals'])
        : [],
      reassuringSignals: Array.isArray(parsed.reassuringSignals)
        ? (parsed.reassuringSignals as string[])
        : [],
      psychologicalTactics: Array.isArray(parsed.psychologicalTactics)
        ? (parsed.psychologicalTactics as ScamAssessment['psychologicalTactics'])
        : [],
      actionPlan: Array.isArray(parsed.actionPlan)
        ? (parsed.actionPlan as ScamAssessment['actionPlan'])
        : [],
      ifAlreadyInteracted: Array.isArray(parsed.ifAlreadyInteracted)
        ? (parsed.ifAlreadyInteracted as ScamAssessment['ifAlreadyInteracted'])
        : [],
      shouldReply: Boolean(parsed.shouldReply),
      replyGuidance: String(parsed.replyGuidance || ''),
      safeReplyTemplate: String(parsed.safeReplyTemplate || ''),
      artifacts,
      webVerificationSummary: webIntel.summary,
      webSources: webIntel.sources,
      analyzedAt: new Date().toISOString(),
    };

    res.json({ assessment });
  } catch (error) {
    console.error('[Kavach AI] /api/analyze error:', error);
    const classified = classifyGeminiError(error);
    res.status(classified.status).json({ error: classified.message });
  }
});

app.post('/api/followup', async (req, res) => {
  try {
    const { question, assessment, originalContent, history } = req.body as {
      question?: string;
      assessment?: ScamAssessment;
      originalContent?: string;
      history?: FollowUpMessage[];
    };

    if (!question || !question.trim()) {
      res.status(400).json({ error: 'Please enter a follow-up question.' });
      return;
    }

    const ai = createGeminiClient();
    const historyTranscript = (Array.isArray(history) ? history : [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Advisor'}: ${m.text}`)
      .join('\n');

    const prompt = `Context of the completed scam assessment:
- Verdict: ${assessment?.verdict || 'unknown'} (Risk Score: ${assessment?.riskScore ?? 'N/A'}/100)
- Category: ${assessment?.scamCategory || 'Unknown'}
- Impersonated Entity: ${assessment?.impersonatedEntity || 'None'}
- Summary: ${assessment?.headlineSummary || 'None'}
- Original Submitted Excerpt: "${(originalContent || '').slice(0, 800)}"

${historyTranscript ? `Previous Follow-up Conversation:\n${historyTranscript}\n` : ''}
User's Follow-up Question:
${question.trim()}

Answer clearly and concisely in 2-5 short sentences or clean bullet points. Give practical, calm, step-by-step safety guidance without alarmism or technical jargon.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are a calm, practical digital safety advisor helping a user make a safe decision after a scam assessment. Never shame the user if they already clicked or paid; focus on immediate protective steps.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      throw new Error('Empty follow-up response.');
    }

    res.json({ answer });
  } catch (error) {
    console.error('[Kavach AI] /api/followup error:', error);
    const classified = classifyGeminiError(error);
    res.status(classified.status).json({ error: classified.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kavach AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
