import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { AKTIVNOSTI, type Aktivnost } from './lib/ruta.ts'

const mjesto = z.object({ naziv: z.string(), lat: z.number(), lon: z.number() }).strict()

const rute = defineCollection({
  loader: glob({ pattern: '*/ruta.yaml', base: './src/rute', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      naziv: z.string(),
      sazetak: z.string().max(160),
      opis: z.string(),
      // Prva aktivnost je glavna: po njoj se računa težina.
      aktivnosti: z.array(z.enum(Object.keys(AKTIVNOSTI) as [Aktivnost, ...Aktivnost[]])).min(1),
      drzava: z.literal('HR'),
      regija: z.string(),
      mjesto: z.string(),
      pojmovi: z.array(z.string()).default([]),
      teren: z.number().int().min(1).max(4),
      podloga: z.partialRecord(z.enum(['asfalt', 'makadam', 'zemlja', 'nepoznato']), z.number()).refine((p) => Math.abs(Object.values(p).reduce((a, b) => a + b, 0) - 100) <= 2, 'Udjeli podloge moraju dati 100 %'),
      parking: z.array(mjesto),
      voda: z.array(mjesto),
      hrana: z.array(mjesto),
      doba: z.string(),
      upozorenja: z.array(z.string()).default([]),
      status: z.enum(['otvorena', 'zatvorena', 'sezonska', 'neprovjerena']),
      statusNapomena: z.string().optional(),
      provjereno: z.date().nullable(),
      // kadar: koji dio visine slike ostaje kad se slika odreže, 0 vrh, 100 dno
      slike: z.array(z.object({ datoteka: image(), kadar: z.number().min(0).max(100).default(50), opis: z.string(), autor: z.string(), licenca: z.string(), licencaUrl: z.url(), izvor: z.url() }).strict()).min(1),
    }).strict()
      .refine((r) => r.status === 'neprovjerena' || r.provjereno, 'Status osim „neprovjerena“ traži datum provjere')
      .refine((r) => !['zatvorena', 'sezonska'].includes(r.status) || r.statusNapomena, 'Zatvorena i sezonska ruta trebaju statusNapomena'),
})

export const collections = { rute }
