const baza = import.meta.env.BASE_URL.replace(/\/$/, '')
/** Adresa unutar stranice, i kad je objavljena u podmapi. */
export const adresa = (put: string) => baza + put

export const KONTAKT = 'https://github.com/kristianvranjes/Utabano/issues/new'
export const STATUSI = { otvorena: 'Otvorena', zatvorena: 'Zatvorena', sezonska: 'Sezonska', neprovjerena: 'Nije provjerena na terenu' } as const
export const PODLOGE = { asfalt: 'Asfalt', makadam: 'Makadam', zemlja: 'Zemlja i šumska staza', nepoznato: 'Nepoznato' } as const
