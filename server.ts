import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const RecommendationRequestSchema = z.object({
  athlete: z.object({
    sport: z.string().min(2).max(60),
    age: z.number().min(8).max(60),
    ageGroup: z.string().max(30).optional().default(''),
    position: z.string().max(80).optional().default(''),
    city: z.string().min(2).max(80),
    state: z.string().min(2).max(80),
    experience: z.string().min(2).max(600),
    achievements: z.string().max(1200).optional().default(''),
    interests: z.string().max(300).optional().default(''),
    travelPreference: z
      .enum(['same-state', 'relocate-for-scholarship', 'any-india'])
      .optional()
      .default('any-india'),
    budgetPriority: z
      .enum(['free-or-scholarship', 'affordable', 'flexible'])
      .optional()
      .default('affordable'),
  }),
  academies: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        name: z.string().min(1).max(160),
        city: z.string().min(1).max(80),
        state: z.string().min(1).max(80),
        sports: z.array(z.string()).max(12),
        coachingInfo: z.string().max(1000),
        facilities: z.string().max(500).optional().default(''),
        feeModel: z.string().max(120).optional().default(''),
      }),
    )
    .min(1)
    .max(30),
  opportunities: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        title: z.string().min(1).max(160),
        opportunityType: z.string().max(40).optional().default('Trial'),
        sport: z.string().min(1).max(60),
        academyName: z.string().max(160).optional().default(''),
        city: z.string().max(80).optional().default(''),
        state: z.string().max(80).optional().default(''),
        eligibility: z.string().max(400).optional().default(''),
        requiredDocuments: z.string().max(400).optional().default(''),
        trialDate: z.string().max(40).optional().default(''),
        registrationDeadline: z.string().max(40).optional().default(''),
      }),
    )
    .max(30)
    .optional()
    .default([]),
});

interface RecommendationResult {
  overallGuidance: string;
  recommendations: Array<{
    academyId: string;
    academyName: string;
    location: string;
    fitReason: string;
    strengths?: string[];
    gapsToCheck?: string[];
    nextSteps: string[];
  }>;
  opportunityRecommendations?: Array<{
    opportunityId: string;
    title: string;
    opportunityType: string;
    academyName: string;
    location: string;
    fitReason: string;
    documentsToPrepare?: string[];
    gapsToCheck?: string[];
    nextSteps: string[];
  }>;
}

const recommendationJsonSchema = {
  type: 'object',
  properties: {
    overallGuidance: {
      type: 'string',
      description: 'Two to three concise sentences summarizing practical guidance for this athlete.',
    },
    recommendations: {
      type: 'array',
      description: 'Up to 3 best-matching academies selected strictly from AVAILABLE ACADEMIES.',
      items: {
        type: 'object',
        properties: {
          academyId: {
            type: 'string',
            description: 'Exact id of the academy from AVAILABLE ACADEMIES.',
          },
          academyName: {
            type: 'string',
            description: 'Exact name of the academy.',
          },
          location: {
            type: 'string',
            description: 'City and State of the academy.',
          },
          fitReason: {
            type: 'string',
            description: 'Clear 2 sentence explanation of why this academy fits the athlete sport, age group, location, budget priority, and travel preference.',
          },
          strengths: {
            type: 'array',
            items: { type: 'string' },
            description: 'Up to 3 short concrete reasons this academy matches (grounded in supplied data).',
          },
          gapsToCheck: {
            type: 'array',
            items: { type: 'string' },
            description: 'Up to 2 honest practical details to verify (e.g., travel distance, hostel availability, fee waivers, equipment lending).',
          },
          nextSteps: {
            type: 'array',
            items: { type: 'string' },
            description: 'Two concrete next steps for contacting or preparing for this academy.',
          },
        },
        required: ['academyId', 'academyName', 'location', 'fitReason', 'strengths', 'gapsToCheck', 'nextSteps'],
      },
    },
    opportunityRecommendations: {
      type: 'array',
      description: 'Up to 3 best-matching trials, scholarships, admissions, or programmes strictly from AVAILABLE OPPORTUNITIES.',
      items: {
        type: 'object',
        properties: {
          opportunityId: {
            type: 'string',
            description: 'Exact id from AVAILABLE OPPORTUNITIES.',
          },
          title: {
            type: 'string',
            description: 'Exact title from AVAILABLE OPPORTUNITIES.',
          },
          opportunityType: {
            type: 'string',
            description: 'Trial, Scholarship, Admission, or Programme.',
          },
          academyName: {
            type: 'string',
            description: 'Hosting academy or scout organization name.',
          },
          location: {
            type: 'string',
            description: 'City and State of the opportunity.',
          },
          fitReason: {
            type: 'string',
            description: 'Concise explanation of why this opportunity matches the athlete age group, sport, position, and goals.',
          },
          documentsToPrepare: {
            type: 'array',
            items: { type: 'string' },
            description: 'Specific required documents parsed strictly from the opportunity requiredDocuments field.',
          },
          gapsToCheck: {
            type: 'array',
            items: { type: 'string' },
            description: 'Up to 2 practical caveats to confirm (deadline urgency, travel, guardian consent for minors, age bracket).',
          },
          nextSteps: {
            type: 'array',
            items: { type: 'string' },
            description: 'Two concrete next steps to apply or prepare documents.',
          },
        },
        required: [
          'opportunityId',
          'title',
          'opportunityType',
          'academyName',
          'location',
          'fitReason',
          'documentsToPrepare',
          'gapsToCheck',
          'nextSteps',
        ],
      },
    },
  },
  required: ['overallGuidance', 'recommendations', 'opportunityRecommendations'],
};

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/recommendations', async (req: Request, res: Response) => {
    const parsed = RecommendationRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please complete your preferred sport, age, city, state, and experience before requesting recommendations.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini recommendations are currently unavailable because the API key is not configured on the server. Please browse academies and opportunities manually.',
      });
      return;
    }

    const { athlete, academies, opportunities } = parsed.data;
    const validAcademyIds = new Set(academies.map((a) => a.id));
    const validOpportunityIds = new Set(opportunities.map((o) => o.id));

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const prompt = [
      'You are a practical Indian grassroots sports mentorship advisor helping young athletes and families from smaller Indian towns make realistic decisions about academies and upcoming trials.',
      'Recommend up to 3 academies strictly from AVAILABLE ACADEMIES and up to 3 opportunities strictly from AVAILABLE OPPORTUNITIES.',
      'Never invent new IDs, names, fee figures, or guarantees. Never generate fake percentage scores or athlete rankings.',
      'Pay close attention to the athlete travelPreference and budgetPriority. Explicitly note honest gapsToCheck (e.g., if an option is in another state, lacks hostel details, or requires equipment/guardian consent if under 18).',
      'For each recommended opportunity, populate documentsToPrepare directly from its requiredDocuments field so the family knows exactly what to bring.',
      '',
      `ATHLETE PROFILE:\n${JSON.stringify(athlete, null, 2)}`,
      '',
      `AVAILABLE ACADEMIES:\n${JSON.stringify(academies, null, 2)}`,
      '',
      `AVAILABLE OPPORTUNITIES:\n${JSON.stringify(opportunities, null, 2)}`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'Return grounded, encouraging recommendations strictly from the supplied academy and opportunity lists. Keep explanations brief, clear, and honest. Never invent numeric match scores or athlete rankings.',
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: recommendationJsonSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try again or browse academies and opportunities manually.',
        });
        return;
      }

      const data = JSON.parse(rawText) as RecommendationResult;
      const filteredAcademies = Array.isArray(data.recommendations)
        ? data.recommendations.filter(
            (rec) => rec && typeof rec.academyId === 'string' && validAcademyIds.has(rec.academyId),
          )
        : [];
      const filteredOpportunities = Array.isArray(data.opportunityRecommendations)
        ? data.opportunityRecommendations.filter(
            (rec) =>
              rec && typeof rec.opportunityId === 'string' && validOpportunityIds.has(rec.opportunityId),
          )
        : [];

      if (filteredAcademies.length === 0 && filteredOpportunities.length === 0) {
        res.status(502).json({
          error: 'No exact matches could be paired with the current directory. Please adjust your sport or browse manually.',
        });
        return;
      }

      res.json({
        overallGuidance: data.overallGuidance || '',
        recommendations: filteredAcademies.slice(0, 3),
        opportunityRecommendations: filteredOpportunities.slice(0, 3),
        source: 'gemini-helium',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected upstream error';
      console.error('Gemini recommendation error:', message);
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'The recommendation service is temporarily busy (quota limit reached). Please try again shortly or browse manually.',
        });
        return;
      }
      if (message.includes('403') || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(503).json({
          error: 'The server Gemini API key could not be verified. Please check Settings > Secrets or browse manually.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to reach Gemini right now. Please try again shortly or browse the academy and opportunity directories manually.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KHELSETU server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start KHELSETU server:', err);
  process.exit(1);
});
