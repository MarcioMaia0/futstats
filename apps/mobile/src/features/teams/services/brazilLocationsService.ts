export type BrazilStateOption = {
  code: string;
  name: string;
};

type IbgeCity = {
  nome?: string;
};

const IBGE_CITIES_ENDPOINT = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados';

export const BRAZIL_STATE_OPTIONS: BrazilStateOption[] = [
  { code: 'AC', name: 'Acre' },
  { code: 'AL', name: 'Alagoas' },
  { code: 'AP', name: 'Amapa' },
  { code: 'AM', name: 'Amazonas' },
  { code: 'BA', name: 'Bahia' },
  { code: 'CE', name: 'Ceara' },
  { code: 'DF', name: 'Distrito Federal' },
  { code: 'ES', name: 'Espirito Santo' },
  { code: 'GO', name: 'Goias' },
  { code: 'MA', name: 'Maranhao' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'PA', name: 'Para' },
  { code: 'PB', name: 'Paraiba' },
  { code: 'PR', name: 'Parana' },
  { code: 'PE', name: 'Pernambuco' },
  { code: 'PI', name: 'Piaui' },
  { code: 'RJ', name: 'Rio de Janeiro' },
  { code: 'RN', name: 'Rio Grande do Norte' },
  { code: 'RS', name: 'Rio Grande do Sul' },
  { code: 'RO', name: 'Rondonia' },
  { code: 'RR', name: 'Roraima' },
  { code: 'SC', name: 'Santa Catarina' },
  { code: 'SP', name: 'Sao Paulo' },
  { code: 'SE', name: 'Sergipe' },
  { code: 'TO', name: 'Tocantins' },
];

const citiesCache = new Map<string, string[]>();

export function searchBrazilStates(query: string, limit = 6) {
  const normalizedQuery = normalizeLocationText(query);

  if (!normalizedQuery) {
    return BRAZIL_STATE_OPTIONS.slice(0, limit);
  }

  return BRAZIL_STATE_OPTIONS
    .filter((state) => {
      return (
        normalizeLocationText(state.name).includes(normalizedQuery) ||
        normalizeLocationText(state.code).includes(normalizedQuery)
      );
    })
    .slice(0, limit);
}

export async function searchBrazilCities(stateValue: string, query: string, limit = 8) {
  const stateCode = resolveBrazilStateCode(stateValue);
  const normalizedQuery = normalizeLocationText(query);

  if (!stateCode || normalizedQuery.length < 2) {
    return [];
  }

  const cities = await fetchBrazilCities(stateCode);

  return cities
    .filter((city) => normalizeLocationText(city).includes(normalizedQuery))
    .slice(0, limit);
}

export function resolveBrazilStateCode(value: string) {
  const normalizedValue = normalizeLocationText(value);

  if (!normalizedValue) {
    return null;
  }

  const match = BRAZIL_STATE_OPTIONS.find((state) => {
    return normalizeLocationText(state.code) === normalizedValue || normalizeLocationText(state.name) === normalizedValue;
  });

  return match?.code ?? null;
}

export function normalizeLocationText(value: string) {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

async function fetchBrazilCities(stateCode: string) {
  const cached = citiesCache.get(stateCode);

  if (cached) {
    return cached;
  }

  const response = await fetch(`${IBGE_CITIES_ENDPOINT}/${stateCode}/municipios?orderBy=nome`);

  if (!response.ok) {
    throw new Error('Nao foi possivel buscar cidades agora.');
  }

  const payload = (await response.json()) as IbgeCity[];
  const cities = payload
    .map((city) => city.nome?.trim() ?? '')
    .filter(Boolean);

  citiesCache.set(stateCode, cities);

  return cities;
}
