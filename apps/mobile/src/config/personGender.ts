import type { OptionSelectItem } from '../components/inputs/OptionSelectField';

export type PersonGender = 'MALE' | 'FEMALE' | 'NON_BINARY' | 'NOT_INFORMED';

export const PERSON_GENDER_OPTIONS: Array<OptionSelectItem<PersonGender>> = [
  { label: 'Masculino', shortLabel: 'Masc.', value: 'MALE' },
  { label: 'Feminino', shortLabel: 'Fem.', value: 'FEMALE' },
  { label: 'Não binário', shortLabel: 'NB', value: 'NON_BINARY' },
  { label: 'Prefiro não informar', shortLabel: 'N/I', value: 'NOT_INFORMED' },
];

export function getPersonGenderLabel(gender: PersonGender | null | undefined) {
  return PERSON_GENDER_OPTIONS.find((option) => option.value === gender)?.label ?? 'Nao informado';
}

export function isBinaryPersonGender(gender: PersonGender | null | undefined): gender is 'MALE' | 'FEMALE' {
  return gender === 'MALE' || gender === 'FEMALE';
}
