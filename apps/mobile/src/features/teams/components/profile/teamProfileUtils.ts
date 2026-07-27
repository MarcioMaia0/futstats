import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

export const QUICK_ACTIONS: Array<{ icon: IoniconName; label: string }> = [
  { icon: 'football-outline', label: 'Criar jogo' },
  { icon: 'calendar-outline', label: 'Agenda' },
  { icon: 'people-outline', label: 'Elenco' },
  { icon: 'megaphone-outline', label: 'Publicar' },
  { icon: 'ticket-outline', label: 'Evento' },
];

export const FEATURED_PLAYERS = [
  { number: '7', role: 'Pivo', name: 'Gui Silva' },
  { number: '10', role: 'Ala', name: 'Dudu' },
  { number: '1', role: 'Goleiro', name: 'Rato' },
] as const;

export const AGENDA_ITEMS = [
  { date: '24', month: 'MAI', title: 'Primeiro jogo do time', subtitle: 'Defina rival, local e horário' },
  { date: '31', month: 'MAI', title: 'Treino aberto', subtitle: 'Organize presenca da base' },
  { date: '07', month: 'JUN', title: 'Evento social', subtitle: 'A confirmar' },
] as const;

export const SUMMARY_FILTERS = [
  { key: 'start', label: 'Início' },
  { key: 'year', label: 'Ano' },
  { key: 'sixMonths', label: '6 meses' },
  { key: 'threeMonths', label: '3 meses' },
  { key: 'month', label: 'Mês' },
] as const;

export type SummaryFilterKey = (typeof SUMMARY_FILTERS)[number]['key'];
export type MatchResult = 'V' | 'E' | 'D';

export type MockMatch = {
  date: string;
  goalsFor: number;
  goalsAgainst: number;
};

export type SummaryStats = {
  draws: number;
  goalsAgainst: number;
  goalsFor: number;
  lastResults: Array<{ label: MatchResult; tone: 'positive' | 'neutral' | 'negative' }>;
  losses: number;
  performanceLabel: string;
  wins: number;
};

export const MOCK_TEAM_MATCHES: MockMatch[] = [
  { date: '2026-07-10', goalsFor: 4, goalsAgainst: 2 },
  { date: '2026-07-03', goalsFor: 1, goalsAgainst: 1 },
  { date: '2026-06-28', goalsFor: 3, goalsAgainst: 0 },
  { date: '2026-06-21', goalsFor: 0, goalsAgainst: 2 },
  { date: '2026-06-14', goalsFor: 5, goalsAgainst: 3 },
  { date: '2026-05-31', goalsFor: 2, goalsAgainst: 2 },
  { date: '2026-05-24', goalsFor: 3, goalsAgainst: 1 },
  { date: '2026-05-17', goalsFor: 1, goalsAgainst: 0 },
  { date: '2026-04-26', goalsFor: 2, goalsAgainst: 4 },
  { date: '2026-04-19', goalsFor: 2, goalsAgainst: 1 },
  { date: '2026-03-29', goalsFor: 1, goalsAgainst: 1 },
  { date: '2026-03-15', goalsFor: 0, goalsAgainst: 1 },
  { date: '2026-02-22', goalsFor: 4, goalsAgainst: 2 },
  { date: '2026-02-08', goalsFor: 3, goalsAgainst: 3 },
  { date: '2026-01-18', goalsFor: 2, goalsAgainst: 0 },
];

export function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function buildSummaryStats(matches: MockMatch[]): SummaryStats {
  const wins = matches.filter((match) => match.goalsFor > match.goalsAgainst).length;
  const losses = matches.filter((match) => match.goalsFor < match.goalsAgainst).length;
  const draws = matches.filter((match) => match.goalsFor === match.goalsAgainst).length;
  const goalsFor = matches.reduce((total, match) => total + match.goalsFor, 0);
  const goalsAgainst = matches.reduce((total, match) => total + match.goalsAgainst, 0);
  const totalMatches = matches.length;
  const performance = totalMatches ? Math.round(((wins * 3 + draws) / (totalMatches * 3)) * 100) : null;

  return {
    draws,
    goalsAgainst,
    goalsFor,
    lastResults: matches.slice(0, 10).map((match) => mapResultTone(match)),
    losses,
    performanceLabel: performance === null ? '--' : `${performance}%`,
    wins,
  };
}

export function formatFoundedLabel(team: {
  founded_day?: number | null;
  founded_month?: number | null;
  founded_year?: number | null;
}) {
  if (team.founded_year && team.founded_month && team.founded_day) {
    const day = `${team.founded_day}`.padStart(2, '0');
    const month = `${team.founded_month}`.padStart(2, '0');
    return `Fundado em ${day}/${month}/${team.founded_year}`;
  }

  if (team.founded_year && team.founded_month) {
    return `Fundado em ${getMonthLabel(team.founded_month)} de ${team.founded_year}`;
  }

  if (team.founded_year) {
    return `Fundado em ${team.founded_year}`;
  }

  return null;
}

export function getAvailableSummaryFilters(now: Date) {
  const month = now.getMonth() + 1;
  return {
    month: true,
    sixMonths: month >= 6,
    start: true,
    threeMonths: month >= 3,
    year: true,
  };
}

export function getMatchesForFilter(matches: readonly MockMatch[], filter: SummaryFilterKey, now: Date) {
  const sortedMatches = [...matches].sort((left, right) => getMatchDate(right).getTime() - getMatchDate(left).getTime());
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (filter === 'year') {
    return sortedMatches.filter((match) => getMatchDate(match).getFullYear() === currentYear);
  }

  if (filter === 'month') {
    return sortedMatches.filter((match) => {
      const date = getMatchDate(match);
      return date.getFullYear() === currentYear && date.getMonth() + 1 === currentMonth;
    });
  }

  if (filter === 'threeMonths') {
    const startMonth = currentMonth - 2;
    return sortedMatches.filter((match) => {
      const date = getMatchDate(match);
      const month = date.getMonth() + 1;
      return date.getFullYear() === currentYear && month >= startMonth && month <= currentMonth;
    });
  }

  if (filter === 'sixMonths') {
    const startMonth = currentMonth - 5;
    return sortedMatches.filter((match) => {
      const date = getMatchDate(match);
      const month = date.getMonth() + 1;
      return date.getFullYear() === currentYear && month >= startMonth && month <= currentMonth;
    });
  }

  return sortedMatches;
}

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getMonthLabel(month: number) {
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return months[month - 1] ?? `${month}`;
}

function mapResultTone(match: MockMatch): { label: MatchResult; tone: 'positive' | 'neutral' | 'negative' } {
  if (match.goalsFor > match.goalsAgainst) {
    return { label: 'V', tone: 'positive' };
  }

  if (match.goalsFor < match.goalsAgainst) {
    return { label: 'D', tone: 'negative' };
  }

  return { label: 'E', tone: 'neutral' };
}

function getMatchDate(match: MockMatch) {
  return new Date(`${match.date}T12:00:00`);
}
