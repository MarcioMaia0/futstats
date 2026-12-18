import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import logoBackground from '../../../assets/backgrounds/logo-background.png';
import { ColorPickerModal, normalizeHexColor } from '../../../components/inputs/ColorPickerModal';
import { ThemeToggle } from '../../../components/inputs/ThemeToggle';
import { ImagePreviewCard } from '../../../components/media/ImagePreviewCard';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { StepNavigationContainer } from '../../../components/navigation/StepNavigationContainer';
import { components, typography } from '../../../theme';
import { defaultTheme } from '../../../theme/tokens';
import { createTemporaryImageUpload } from '../../media/services/temporaryUploadService';
import {
  ATHLETE_SQUAD_GENDER_CATEGORY_OPTIONS,
  getAgeCategoryLabel,
  getModalityLabel,
  getSocialPlatformIcon,
  getSocialPlatformLabel,
  SPORT_MODALITIES,
  TEAM_SOCIAL_PLATFORM_OPTIONS,
  TEAM_SQUAD_CONFIG_AGE_CATEGORY_OPTIONS,
} from '../config/teamOptions';
import {
  createTeam,
  type CreatedTeamResult,
  type CreateTeamPayload,
  type HomeMatchCapability,
  type ModalityFrameCount,
  type SocialPlatform,
  type SportModality,
  type TeamGeocodePrecision,
  type TeamSquadAgeCategory,
  type TeamSquadConfigurationPayload,
  type TeamSquadGenderCategory,
} from '../services/teamService';
import {
  normalizeLocationText,
  searchBrazilCities,
  searchBrazilStates,
  type BrazilStateOption,
} from '../services/brazilLocationsService';
import {
  fetchVenueDetails,
  searchDistrictPredictions,
  searchVenuePredictions,
  type PlacePrediction,
} from '../services/googlePlacesService';

type CreateTeamWizardScreenProps = {
  onBack?: () => void;
  onCreated?: (result: CreatedTeamResult) => void;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

type TeamColorKey = 'firstColor' | 'secondColor' | 'thirdColor';
type ModalitySquadConfig = {
  categories: Partial<Record<TeamSquadAgeCategory, TeamSquadGenderCategory[]>>;
};

type SocialAccountDraft = {
  channelUrl: string;
  handle: string;
  publishEnabled: boolean;
};

type WizardDraft = {
  crestUploadToken: string;
  firstColor: string;
  foundedDay: string;
  foundedMonth: string;
  foundedYear: string;
  hasPrimaryVenue: boolean;
  modalityFrameCounts: Partial<Record<SportModality, ModalityFrameCount>>;
  modalitySquadConfigs: Partial<Record<SportModality, ModalitySquadConfig>>;
  modalities: SportModality[];
  name: string;
  primaryVenue: {
    addressDistrict: string;
    addressLine: string;
    addressNumber: string;
    latitude: number | null;
    longitude: number | null;
    name: string;
    postalCode: string;
    regionCity: string;
    regionState: string;
    regionZone: string;
  };
  geocodePrecision: TeamGeocodePrecision | null;
  latitude: number | null;
  longitude: number | null;
  regionCity: string;
  regionState: string;
  regionZone: string;
  secondColor: string;
  selectedSocialPlatform: SocialPlatform;
  socialAccounts: Record<SocialPlatform, SocialAccountDraft>;
  thirdColor: string;
};

const TOTAL_STEPS = 5;
const MODALITY_OPTIONS: SportModality[] = SPORT_MODALITIES;
const SQUAD_AGE_OPTIONS = TEAM_SQUAD_CONFIG_AGE_CATEGORY_OPTIONS;
const SQUAD_GENDER_OPTIONS = ATHLETE_SQUAD_GENDER_CATEGORY_OPTIONS;
const SOCIAL_TABS: Array<{ label: string; platform: SocialPlatform }> = TEAM_SOCIAL_PLATFORM_OPTIONS;
const DEFAULT_BORDER_STYLE = { borderColor: defaultTheme.border.default };

const INITIAL_DRAFT: WizardDraft = {
  crestUploadToken: '',
  firstColor: '',
  foundedDay: '',
  foundedMonth: '',
  foundedYear: '',
  hasPrimaryVenue: false,
  modalityFrameCounts: {},
  modalitySquadConfigs: {},
  modalities: [],
  name: '',
  primaryVenue: {
    addressDistrict: '',
    addressLine: '',
    addressNumber: '',
    latitude: null,
    longitude: null,
    name: '',
    postalCode: '',
    regionCity: '',
    regionState: '',
    regionZone: '',
  },
  geocodePrecision: null,
  latitude: null,
  longitude: null,
  regionCity: '',
  regionState: '',
  regionZone: '',
  secondColor: '',
  selectedSocialPlatform: 'INSTAGRAM',
  socialAccounts: buildInitialSocialAccounts(),
  thirdColor: '',
};

export function CreateTeamWizardScreen({ onBack, onCreated }: CreateTeamWizardScreenProps) {
  const { height, width } = useWindowDimensions();
  const [crestPreviewUrl, setCrestPreviewUrl] = useState<string | null>(null);
  const [draft, setDraft] = useState<WizardDraft>(INITIAL_DRAFT);
  const [activeColorField, setActiveColorField] = useState<TeamColorKey | null>(null);
  const [colorDraftValue, setColorDraftValue] = useState('');
  const [categoryConfigModalModality, setCategoryConfigModalModality] = useState<SportModality | null>(null);
  const [isCrestUploading, setIsCrestUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCitySearchLoading, setIsCitySearchLoading] = useState(false);
  const [isDistrictSearchLoading, setIsDistrictSearchLoading] = useState(false);
  const [isManualLocationEditing, setIsManualLocationEditing] = useState(false);
  const [isPrimaryVenueModalOpen, setIsPrimaryVenueModalOpen] = useState(false);
  const [isVenueDetailsLoading, setIsVenueDetailsLoading] = useState(false);
  const [isVenueSearchLoading, setIsVenueSearchLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeWizardModality, setActiveWizardModality] = useState<SportModality>('FUTSAL');
  const [step, setStep] = useState(0);
  const [selectedVenueQuery, setSelectedVenueQuery] = useState<string | null>(null);
  const [selectedDistrictQuery, setSelectedDistrictQuery] = useState<string | null>(null);
  const [locationCityOptions, setLocationCityOptions] = useState<string[]>([]);
  const [locationDistrictOptions, setLocationDistrictOptions] = useState<PlacePrediction[]>([]);
  const [locationSearchMessage, setLocationSearchMessage] = useState<string | null>(null);
  const [locationDistrictSearchMessage, setLocationDistrictSearchMessage] = useState<string | null>(null);
  const [venuePredictions, setVenuePredictions] = useState<PlacePrediction[]>([]);
  const [venueSearchMessage, setVenueSearchMessage] = useState<string | null>(null);

  const shellWidth = Math.min(width - 32, 600);
  const backgroundLogoWidth = Math.max(width * 1.26, 360);
  const backgroundLogoHeight = Math.min(height * 0.56, backgroundLogoWidth * 1.16);
  const selectedSocialDraft = draft.socialAccounts[draft.selectedSocialPlatform];
  const primaryVenueSummary = useMemo(() => {
    if (!draft.primaryVenue.name.trim()) {
      return 'Nenhuma quadra principal definida ainda.';
    }

    const summaryParts = [
      draft.primaryVenue.name.trim(),
      [draft.primaryVenue.regionCity.trim(), draft.primaryVenue.regionState.trim()].filter(Boolean).join(' - '),
    ].filter(Boolean);

    return summaryParts.join(' • ');
  }, [draft.primaryVenue]);
  const primaryVenueLocationSummary = useMemo(() => {
    return buildLocationSummary({
      city: draft.primaryVenue.regionCity,
      state: draft.primaryVenue.regionState,
      district: draft.primaryVenue.addressDistrict,
    });
  }, [draft.primaryVenue.addressDistrict, draft.primaryVenue.regionCity, draft.primaryVenue.regionState]);
  const hasVenueLocation = hasPrimaryVenueLocation(draft);
  const shouldShowManualLocationFields = !hasVenueLocation || isManualLocationEditing;
  const locationStateOptions = useMemo(() => {
    if (!shouldShowManualLocationFields) {
      return [];
    }

    return searchBrazilStates(draft.regionState);
  }, [draft.regionState, shouldShowManualLocationFields]);
  const shouldShowStateOptions = useMemo(
    () =>
      Boolean(
        draft.regionState.trim() &&
          locationStateOptions.length &&
          !locationStateOptions.some((option) => normalizeLocationText(option.name) === normalizeLocationText(draft.regionState)),
      ),
    [draft.regionState, locationStateOptions],
  );
  const shouldShowCityOptions = useMemo(
    () =>
      Boolean(
        !isCitySearchLoading &&
          locationCityOptions.length &&
          !locationCityOptions.some((city) => normalizeLocationText(city) === normalizeLocationText(draft.regionCity)),
      ),
    [isCitySearchLoading, locationCityOptions, draft.regionCity],
  );
  const shouldShowDistrictOptions = useMemo(
    () =>
      Boolean(
        !isDistrictSearchLoading &&
          locationDistrictOptions.length &&
          !locationDistrictOptions.some((prediction) => normalizeLocationText(prediction.primaryText) === normalizeLocationText(draft.regionZone)),
      ),
    [isDistrictSearchLoading, locationDistrictOptions, draft.regionZone],
  );

  useEffect(() => {
    if (!isPrimaryVenueModalOpen) {
      setIsVenueSearchLoading(false);
      setVenuePredictions([]);
      setVenueSearchMessage(null);
      return;
    }

    const query = draft.primaryVenue.name.trim();
    if (query.length < 3 || query === selectedVenueQuery) {
      setIsVenueSearchLoading(false);
      setVenuePredictions([]);
      setVenueSearchMessage(null);
      return;
    }

    let isActive = true;
    const timeoutId = setTimeout(async () => {
      setIsVenueSearchLoading(true);
      setVenueSearchMessage(null);

      try {
        const predictions = await searchVenuePredictions(query);
        if (!isActive) {
          return;
        }

        setVenuePredictions(predictions);
        setVenueSearchMessage(predictions.length ? null : 'Nenhum local encontrado. Você pode preencher manualmente.');
      } catch (error) {
        if (!isActive) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Não foi possível buscar locais agora.';
        setVenuePredictions([]);
        setVenueSearchMessage(message);
      } finally {
        if (isActive) {
          setIsVenueSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [draft.primaryVenue.name, isPrimaryVenueModalOpen, selectedVenueQuery]);

  useEffect(() => {
    if (!shouldShowManualLocationFields || !draft.regionState.trim() || draft.regionCity.trim().length < 2) {
      setIsCitySearchLoading(false);
      setLocationCityOptions([]);
      setLocationSearchMessage(null);
      return;
    }

    let isActive = true;
    const timeoutId = setTimeout(async () => {
      setIsCitySearchLoading(true);
      setLocationSearchMessage(null);

      try {
        const cities = await searchBrazilCities(draft.regionState, draft.regionCity);

        if (!isActive) {
          return;
        }

        setLocationCityOptions(cities);
        setLocationSearchMessage(cities.length ? null : 'Nenhuma cidade encontrada para esse estado.');
      } catch (error) {
        if (!isActive) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Nao foi possivel buscar cidades agora.';
        setLocationCityOptions([]);
        setLocationSearchMessage(message);
      } finally {
        if (isActive) {
          setIsCitySearchLoading(false);
        }
      }
    }, 250);

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [draft.regionCity, draft.regionState, shouldShowManualLocationFields]);

  useEffect(() => {
    const districtQuery = draft.regionZone.trim();

    if (
      !shouldShowManualLocationFields ||
      !draft.regionState.trim() ||
      !draft.regionCity.trim() ||
      districtQuery.length < 3 ||
      districtQuery === selectedDistrictQuery
    ) {
      setIsDistrictSearchLoading(false);
      setLocationDistrictOptions([]);
      setLocationDistrictSearchMessage(null);
      return;
    }

    let isActive = true;
    const timeoutId = setTimeout(async () => {
      setIsDistrictSearchLoading(true);
      setLocationDistrictSearchMessage(null);

      try {
        const predictions = await searchDistrictPredictions({
          city: draft.regionCity,
          district: districtQuery,
          state: draft.regionState,
        });

        if (!isActive) {
          return;
        }

        setLocationDistrictOptions(predictions);
        setLocationDistrictSearchMessage(predictions.length ? null : 'Nenhum bairro encontrado para essa cidade.');
      } catch (error) {
        if (!isActive) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Nao foi possivel buscar bairros agora.';
        setLocationDistrictOptions([]);
        setLocationDistrictSearchMessage(message);
      } finally {
        if (isActive) {
          setIsDistrictSearchLoading(false);
        }
      }
    }, 350);

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [draft.regionCity, draft.regionState, draft.regionZone, selectedDistrictQuery, shouldShowManualLocationFields]);

  function updateDraft<K extends keyof WizardDraft>(key: K, value: WizardDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function handleSelectTeamRegionState(stateOption: BrazilStateOption) {
    setDraft((current) => ({
      ...current,
      regionCity: '',
      regionState: stateOption.name,
      regionZone: '',
    }));
    setLocationCityOptions([]);
    setLocationDistrictOptions([]);
    setLocationSearchMessage(null);
    setLocationDistrictSearchMessage(null);
    setSelectedDistrictQuery(null);
  }

  function handleSelectTeamRegionCity(city: string) {
    setDraft((current) => ({
      ...current,
      geocodePrecision: null,
      latitude: null,
      longitude: null,
      regionCity: city,
      regionZone: '',
    }));
    setLocationCityOptions([]);
    setLocationDistrictOptions([]);
    setLocationSearchMessage(null);
    setLocationDistrictSearchMessage(null);
    setSelectedDistrictQuery(null);
  }

  async function handleSelectTeamRegionDistrict(prediction: PlacePrediction) {
    setLocationDistrictSearchMessage(null);
    setIsDistrictSearchLoading(true);

    try {
      const details = await fetchVenueDetails(prediction.placeId);
      const district = details.addressDistrict || details.regionZone || details.name || prediction.primaryText;

      setDraft((current) => ({
        ...current,
        geocodePrecision: details.latitude !== null && details.longitude !== null ? 'DISTRICT' : current.geocodePrecision,
        latitude: details.latitude ?? current.latitude,
        longitude: details.longitude ?? current.longitude,
        regionCity: details.regionCity || current.regionCity,
        regionState: details.regionState || current.regionState,
        regionZone: district,
      }));
      setSelectedDistrictQuery(district);
      setLocationDistrictOptions([]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nao foi possivel preencher o bairro automaticamente.';
      setLocationDistrictSearchMessage(message);
    } finally {
      setIsDistrictSearchLoading(false);
    }
  }

  function handleUsePrimaryVenueLocation() {
    setDraft((current) => ({
      ...current,
      geocodePrecision: current.primaryVenue.latitude !== null && current.primaryVenue.longitude !== null ? 'VENUE' : null,
      latitude: current.primaryVenue.latitude,
      longitude: current.primaryVenue.longitude,
      regionCity: current.primaryVenue.regionCity,
      regionState: current.primaryVenue.regionState,
      regionZone: current.primaryVenue.addressDistrict || current.primaryVenue.regionZone,
    }));
    setIsManualLocationEditing(false);
    setLocationCityOptions([]);
    setLocationDistrictOptions([]);
    setLocationSearchMessage(null);
    setLocationDistrictSearchMessage(null);
    setSelectedDistrictQuery(null);
  }

  function updatePrimaryVenue<K extends keyof WizardDraft['primaryVenue']>(
    key: K,
    value: WizardDraft['primaryVenue'][K],
  ) {
    setDraft((current) => ({
      ...current,
      primaryVenue: {
        ...current.primaryVenue,
        [key]: value,
      },
    }));
  }

  function handleAdvanceStep() {
    setErrorMessage(null);

    if (step === 0 && !draft.name.trim()) {
      setErrorMessage('O nome do time é obrigatório.');
      return;
    }

    const foundationValidationError = getFoundationValidationError(draft);
    if (step === 2 && foundationValidationError) {
      setErrorMessage(foundationValidationError);
      return;
    }

    if (step < TOTAL_STEPS - 1) {
      setStep((current) => current + 1);
    }
  }

  function handleGoBack() {
    setErrorMessage(null);

    if (step === 0) {
      onBack?.();
      return;
    }

    setStep((current) => current - 1);
  }

  function handleSelectWizardModality(modality: SportModality) {
    setActiveWizardModality(modality);
  }

  function handleOpenCategoryConfigModal(modality: SportModality) {
    setActiveWizardModality(modality);
    setDraft((current) => {
      if (isModalityConfigured(current.modalitySquadConfigs[modality])) {
        return current;
      }

      const nextConfigs = {
        ...current.modalitySquadConfigs,
        [modality]: buildDefaultModalitySquadConfig(),
      };

      return syncDraftModalitiesFromConfigs({
        ...current,
        modalitySquadConfigs: nextConfigs,
      });
    });
    setCategoryConfigModalModality(modality);
  }

  function handleToggleModalCategory(modality: SportModality, ageCategory: TeamSquadAgeCategory, value: boolean) {
    setDraft((current) => {
      const currentConfig = current.modalitySquadConfigs[modality] ?? { categories: {} };
      const nextCategories = { ...currentConfig.categories };

      if (value) {
        nextCategories[ageCategory] = nextCategories[ageCategory]?.length ? nextCategories[ageCategory] : ['MALE'];
      } else {
        delete nextCategories[ageCategory];
      }

      const nextConfigs = {
        ...current.modalitySquadConfigs,
        [modality]: { categories: nextCategories },
      };

      return {
        ...syncDraftModalitiesFromConfigs({
          ...current,
          modalitySquadConfigs: nextConfigs,
        }),
      };
    });
  }

  function handleToggleModalCategoryGender(
    modality: SportModality,
    ageCategory: TeamSquadAgeCategory,
    genderCategory: TeamSquadGenderCategory,
    value: boolean,
  ) {
    setDraft((current) => {
      const currentConfig = current.modalitySquadConfigs[modality] ?? { categories: {} };
      const currentGenders = currentConfig.categories[ageCategory] ?? [];
      const nextGenders = value
        ? uniqueValues([...currentGenders, genderCategory])
        : currentGenders.filter((item) => item !== genderCategory);
      const nextCategories = { ...currentConfig.categories };

      if (nextGenders.length) {
        nextCategories[ageCategory] = nextGenders;
      } else {
        delete nextCategories[ageCategory];
      }

      const nextConfigs = {
        ...current.modalitySquadConfigs,
        [modality]: { categories: nextCategories },
      };

      return syncDraftModalitiesFromConfigs({
        ...current,
        modalitySquadConfigs: nextConfigs,
      });
    });
  }

  function handleSelectModalityFrameCount(modality: SportModality, frameCount: ModalityFrameCount) {
    setDraft((current) => {
      return {
        ...current,
        modalityFrameCounts: {
          ...current.modalityFrameCounts,
          [modality]: frameCount,
        },
      };
    });
  }

  function updateSocial(platform: SocialPlatform, patch: Partial<SocialAccountDraft>) {
    setDraft((current) => {
      return {
        ...current,
        socialAccounts: {
          ...current.socialAccounts,
          [platform]: {
            ...current.socialAccounts[platform],
            ...patch,
          },
        },
      };
    });
  }

  function handlePrimaryVenueToggle() {
    setDraft((current) => {
      const nextValue = !current.hasPrimaryVenue;

      return {
        ...current,
        hasPrimaryVenue: nextValue,
        primaryVenue: nextValue ? current.primaryVenue : INITIAL_DRAFT.primaryVenue,
      };
    });

    setIsManualLocationEditing(false);
  }

  async function handleSelectVenuePrediction(prediction: PlacePrediction) {
    setErrorMessage(null);
    setVenueSearchMessage(null);
    setIsVenueDetailsLoading(true);

    try {
      const venueDetails = await fetchVenueDetails(prediction.placeId);

      setDraft((current) => ({
        ...current,
        geocodePrecision: venueDetails.latitude !== null && venueDetails.longitude !== null ? 'VENUE' : current.geocodePrecision,
        latitude: venueDetails.latitude ?? current.latitude,
        longitude: venueDetails.longitude ?? current.longitude,
        primaryVenue: {
          ...current.primaryVenue,
          addressDistrict: venueDetails.addressDistrict || current.primaryVenue.addressDistrict,
          addressLine: venueDetails.addressLine || current.primaryVenue.addressLine,
          addressNumber: venueDetails.addressNumber || current.primaryVenue.addressNumber,
          latitude: venueDetails.latitude ?? current.primaryVenue.latitude,
          longitude: venueDetails.longitude ?? current.primaryVenue.longitude,
          name: venueDetails.name || prediction.primaryText || current.primaryVenue.name,
          postalCode: venueDetails.postalCode || current.primaryVenue.postalCode,
          regionCity: venueDetails.regionCity || current.primaryVenue.regionCity,
          regionState: venueDetails.regionState || current.primaryVenue.regionState,
          regionZone: venueDetails.regionZone || current.primaryVenue.regionZone,
        },
      }));

      setSelectedVenueQuery(venueDetails.name || prediction.primaryText || prediction.description);
      setVenuePredictions([]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível preencher a quadra automaticamente.';
      setVenueSearchMessage(message);
    } finally {
      setIsVenueDetailsLoading(false);
    }
  }

  function handleOpenColorPicker(field: TeamColorKey) {
    setActiveColorField(field);
    setColorDraftValue(draft[field] || '');
  }

  function handleCloseColorPicker() {
    setActiveColorField(null);
    setColorDraftValue('');
  }

  function handleApplyColorSelection(nextColor?: string) {
    if (!activeColorField) {
      return;
    }

    const candidate = nextColor ?? colorDraftValue;
    if (!candidate.trim()) {
      updateDraft(activeColorField, '');
      setErrorMessage(null);
      handleCloseColorPicker();
      return;
    }

    const normalized = normalizeHexColor(candidate);
    if (!normalized) {
      setErrorMessage('Informe uma cor hexadecimal válida, como #F2AD24.');
      return;
    }

    updateDraft(activeColorField, normalized);
    setErrorMessage(null);
    handleCloseColorPicker();
  }

  async function handlePickCrestFromLibrary() {
    setErrorMessage(null);

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      setErrorMessage('Permissão para galeria não foi concedida.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      base64: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    await handleTemporaryCrestUpload(result.assets[0], 'gallery');
  }

  async function handlePickCrestFromCamera() {
    setErrorMessage(null);

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      setErrorMessage('Permissão para câmera não foi concedida.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      base64: true,
      cameraType: ImagePicker.CameraType.back,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    await handleTemporaryCrestUpload(result.assets[0], 'camera');
  }

  async function handleTemporaryCrestUpload(
    asset: ImagePicker.ImagePickerAsset,
    source: 'camera' | 'gallery',
  ) {
    if (!asset.base64 || !asset.mimeType) {
      setErrorMessage('Não foi possível preparar a imagem do escudo.');
      return;
    }

    setIsCrestUploading(true);

    try {
      const dataUrl = `data:${asset.mimeType};base64,${asset.base64}`;
      const byteSize =
        typeof asset.fileSize === 'number'
          ? asset.fileSize
          : Math.ceil((asset.base64.length * 3) / 4);

      const uploadResult = await createTemporaryImageUpload({
        byteSize,
        dataUrl,
        domain: 'TEAMS',
        metadata: {
          assetName: asset.fileName ?? null,
          assetWidth: asset.width,
          assetHeight: asset.height,
          source,
        },
        mimeType: asset.mimeType,
        purpose: 'TEAM_CREST',
      });

      setCrestPreviewUrl(uploadResult.publicUrl);
      updateDraft('crestUploadToken', uploadResult.uploadToken);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível enviar o escudo agora.';
      setErrorMessage(message);
    } finally {
      setIsCrestUploading(false);
    }
  }

  function handleSavePrimaryVenue() {
    setDraft((current) => ({
      ...current,
      geocodePrecision: isManualLocationEditing
        ? current.geocodePrecision
        : current.primaryVenue.latitude !== null && current.primaryVenue.longitude !== null
          ? 'VENUE'
          : current.geocodePrecision,
      latitude: isManualLocationEditing ? current.latitude : current.primaryVenue.latitude ?? current.latitude,
      longitude: isManualLocationEditing ? current.longitude : current.primaryVenue.longitude ?? current.longitude,
      regionState: isManualLocationEditing ? current.regionState : current.primaryVenue.regionState || current.regionState,
      regionCity: isManualLocationEditing ? current.regionCity : current.primaryVenue.regionCity || current.regionCity,
      regionZone: isManualLocationEditing ? current.regionZone : current.primaryVenue.addressDistrict || current.primaryVenue.regionZone || current.regionZone,
    }));
    setIsPrimaryVenueModalOpen(false);
  }

  async function handleSubmit() {
    setErrorMessage(null);

    if (!draft.name.trim()) {
      setErrorMessage('O nome do time é obrigatório.');
      setStep(0);
      return;
    }

    const foundationValidationError = getFoundationValidationError(draft);
    if (foundationValidationError) {
      setErrorMessage(foundationValidationError);
      setStep(2);
      return;
    }

    const configuredModalities = getConfiguredModalities(draft.modalitySquadConfigs);
    const modalityWithoutFrameCount = configuredModalities.find((modality) => !draft.modalityFrameCounts[modality]);
    if (modalityWithoutFrameCount) {
      setErrorMessage(`Escolha a quantidade de quadros para ${getModalityLabel(modalityWithoutFrameCount)}.`);
      setStep(3);
      return;
    }

    setIsSubmitting(true);

    try {
      const createdTeam = await createTeam(buildPayload(draft));
      onCreated?.(createdTeam);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível criar o time agora.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View className="flex-1" {...hookProps('create-team-container-main')}>
      <Image
        className="absolute z-0"
        resizeMode="contain"
        source={logoBackground}
        {...hookProps('create-team-image-background-logo')}
        style={[
          {
            height: backgroundLogoHeight,
            left: -(width * 0.4),
            top: -(backgroundLogoHeight * 0.1),
            width: backgroundLogoWidth,
          },
        ]}
      />

      <ScrollView className="flex-1" contentContainerClassName="grow items-center px-4 pb-8 pt-3" {...hookProps('create-team-container-scroll')}>
        <View className="z-[1] gap-4" style={{ width: shellWidth }} {...hookProps('create-team-container-shell')}>
          <View className="min-h-[42px] flex-row items-center justify-between" {...hookProps('create-team-container-header')}>
            <BackCircleButton onPress={handleGoBack} {...hookProps('create-team-button-back')} />
            <Text className="font-slab text-4xl text-brand-gold uppercase" {...hookProps('create-team-text-title')}>Criar time</Text>
            <View className="h-[42px] w-[42px]" {...hookProps('create-team-header-spacer')} />
          </View>

          <StepNavigationContainer currentStep={step} totalSteps={TOTAL_STEPS}>
            <View className="gap-4 w-full" {...hookProps(`create-team-container-step-${step}`)}>
              {step === 0 && (
                <View className="gap-5" {...hookProps('create-team-step-name')}>
                  <SectionTitle centered hookId="create-team-text-name-title" icon="shield-outline" title="Qual o nome do seu time?" />
                  <TextInput
                    autoCapitalize="words"
                    className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                    style={DEFAULT_BORDER_STYLE}
                    onChangeText={(value) => updateDraft('name', value)}
                    placeholder="Ex.: Vila Nova FC"
                    placeholderTextColor={defaultTheme.text.muted}
                    value={draft.name}
                    {...hookProps('create-team-input-name')}
                  />
                  <Text className="text-base leading-6 text-text-muted" {...hookProps('create-team-text-name-helper')}>
                    Digite o nome completo do time. Depois você escolhe como ele será exibido.
                  </Text>
                </View>
              )}

              {step === 1 && (
                <View className="gap-5" {...hookProps('create-team-step-crest')}>
                  <Text className="font-slab text-3xl text-brand-gold uppercase" {...hookProps('create-team-text-crest-title')}>Escolha o escudo do time</Text>
                  <View {...hookProps('create-team-card-crest-preview')}>
                    <ImagePreviewCard
                      hookId="create-team-crest-preview"
                      imageUri={crestPreviewUrl}
                      isUploading={isCrestUploading}
                      onPickFromCamera={() => void handlePickCrestFromCamera()}
                      onPickFromLibrary={() => void handlePickCrestFromLibrary()}
                      pickerTitle={crestPreviewUrl ? 'Alterar escudo' : 'Adicionar escudo'}
                      title={crestPreviewUrl ? 'Escudo pronto para usar' : 'Escudo opcional'}
                    />
                  </View>
                </View>
              )}

              {step === 2 && (
                <View className="gap-5" {...hookProps('create-team-step-identity')}>
                  <View className="gap-3" {...hookProps('create-team-container-foundation-and-colors')}>
                    <SectionTitle icon="calendar-outline" title="Data de fundação" />
                    <Text className="text-base leading-6 text-text-muted">
                      Preencha apenas o que você souber. O ano pode ser informado sozinho.
                    </Text>
                    <View className="flex-row gap-[10px]" {...hookProps('create-team-container-foundation-date')}>
                      <TextInput
                        keyboardType="number-pad"
                        maxLength={2}
                        onChangeText={(value) => updateDraft('foundedDay', sanitizeNumericInput(value, 2))}
                        onBlur={() => updateDraft('foundedDay', formatPartialDateSegment(draft.foundedDay))}
                        placeholder="Dia"
                        placeholderTextColor={defaultTheme.text.muted}
                        className="min-h-[50px] w-[60px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                        style={DEFAULT_BORDER_STYLE}
                        value={draft.foundedDay}
                        {...hookProps('create-team-input-founded-day')}
                      />
                      <TextInput
                        keyboardType="number-pad"
                        maxLength={2}
                        onChangeText={(value) => updateDraft('foundedMonth', sanitizeNumericInput(value, 2))}
                        onBlur={() => updateDraft('foundedMonth', formatPartialDateSegment(draft.foundedMonth))}
                        placeholder="Mês"
                        placeholderTextColor={defaultTheme.text.muted}
                        className="min-h-[50px] w-[100px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                        style={DEFAULT_BORDER_STYLE}
                        value={draft.foundedMonth}
                        {...hookProps('create-team-input-founded-month')}
                      />
                      <TextInput
                        keyboardType="number-pad"
                        maxLength={4}
                        onChangeText={(value) => updateDraft('foundedYear', sanitizeNumericInput(value, 4))}
                        placeholder="Ano"
                        placeholderTextColor={defaultTheme.text.muted}
                        className="min-h-[50px] w-[100px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                        style={DEFAULT_BORDER_STYLE}
                        value={draft.foundedYear}
                        {...hookProps('create-team-input-founded-year')}
                      />
                    </View>

                    <View className="h-2" />
                    <SectionTitle icon="color-palette-outline" title="Cores do time" />
                    <Text className="text-base leading-6 text-text-muted">
                      Escolha as cores principais do time para começar a formar a identidade visual.
                    </Text>
                    <View className="flex-row gap-3" {...hookProps('create-team-container-color-previews')}>
                      {renderColorPreview({
                        hookId: 'create-team-button-first-color-preview',
                        label: 'Primeira cor',
                        onPress: () => handleOpenColorPicker('firstColor'),
                        value: draft.firstColor,
                      })}
                      {renderColorPreview({
                        hookId: 'create-team-button-second-color-preview',
                        label: 'Segunda cor',
                        onPress: () => handleOpenColorPicker('secondColor'),
                        value: draft.secondColor,
                      })}
                      {renderColorPreview({
                        hookId: 'create-team-button-third-color-preview',
                        label: 'Terceira cor',
                        onPress: () => handleOpenColorPicker('thirdColor'),
                        value: draft.thirdColor,
                      })}
                    </View>
                    <TextInput
                      autoCapitalize="characters"
                      onChangeText={(value) => updateDraft('firstColor', normalizeHexColor(value) ?? value)}
                      placeholder="Primeira cor"
                      placeholderTextColor={defaultTheme.text.muted}
                      className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                      style={DEFAULT_BORDER_STYLE}
                      value={draft.firstColor}
                      {...hookProps('create-team-input-first-color')}
                    />
                    <TextInput
                      autoCapitalize="characters"
                      onChangeText={(value) => updateDraft('secondColor', normalizeHexColor(value) ?? value)}
                      placeholder="Segunda cor"
                      placeholderTextColor={defaultTheme.text.muted}
                      className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                      style={DEFAULT_BORDER_STYLE}
                      value={draft.secondColor}
                      {...hookProps('create-team-input-second-color')}
                    />
                    <TextInput
                      autoCapitalize="characters"
                      onChangeText={(value) => updateDraft('thirdColor', normalizeHexColor(value) ?? value)}
                      placeholder="Terceira cor"
                      placeholderTextColor={defaultTheme.text.muted}
                      className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                      style={DEFAULT_BORDER_STYLE}
                      value={draft.thirdColor}
                      {...hookProps('create-team-input-third-color')}
                    />
                  </View>
                </View>
              )}

              {step === 3 && (
                <View className="gap-5" {...hookProps('create-team-step-modalities-location')}>
                  <View className="gap-3 mb-3" {...hookProps('create-team-container-modalities')}>
                    <SectionTitle hookId="create-team-text-modalities-title" icon="football-outline" title="Modalidades" />
                    <View className="flex-row items-start gap-[10px]" {...hookProps('create-team-container-modality-options')}>
                      {MODALITY_OPTIONS.map((modality) => {
                        const isActive = activeWizardModality === modality;
                        const isConfigured = isModalityConfigured(draft.modalitySquadConfigs[modality]);
                        const selectedFrameCount = draft.modalityFrameCounts[modality] ?? null;

                        return (
                          <View className="min-w-0 flex-1 gap-2" key={modality} {...hookProps(`create-team-container-modality-${modality.toLowerCase()}`)}>
                            <Pressable
                              accessibilityRole="button"
                              className={`min-h-[50px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-[10px] py-[10px] ${isActive ? 'bg-brand-gold' : 'bg-surface-muted'}`}
                              onPress={() => handleSelectWizardModality(modality)}
                              style={{ borderColor: isActive ? defaultTheme.color.primary : defaultTheme.border.default }}
                              {...hookProps(`create-team-button-modality-${modality.toLowerCase()}`)}
                            >
                              <Text className={`text-center text-base font-bold leading-6 ${isActive ? 'text-[#17120A]' : 'text-white'}`} {...hookProps(`create-team-text-modality-${modality.toLowerCase()}`)}>
                                {getModalityLabel(modality)}
                              </Text>
                              {isConfigured ? (
                                <Ionicons color={isActive ? '#17120A' : defaultTheme.color.primary} name="checkmark-circle" size={16} />
                              ) : null}
                            </Pressable>

                            {isActive ? (
                              <View className="gap-1" {...hookProps(`create-team-container-modality-${modality.toLowerCase()}-frame-count`)}>
                                <View className="flex-row" {...hookProps(`create-team-container-modality-${modality.toLowerCase()}-frame-count-options`)}>
                                  {([1, 2] as const).map((frameCount) => {
                                    const isFrameCountSelected = selectedFrameCount === frameCount;
                                    const frameCountShapeClass =
                                      frameCount === 1
                                        ? 'rounded-tl-lg rounded-bl-lg'
                                        : 'rounded-tr-lg rounded-br-lg';

                                    return (
                                      <Pressable
                                        accessibilityRole="button"
                                        className={`${frameCountShapeClass} flex-1 border py-1 ${
                                          isFrameCountSelected
                                            ? 'bg-brand-gold'
                                            : 'bg-surface-muted'
                                        }`}
                                        key={frameCount}
                                        onPress={() => handleSelectModalityFrameCount(modality, frameCount)}
                                        style={{ borderColor: isFrameCountSelected ? defaultTheme.color.primary : defaultTheme.border.default }}
                                        {...hookProps(`create-team-button-modality-${modality.toLowerCase()}-frame-count-${frameCount}`)}
                                      >
                                        <Text className={`text-center text-base font-bold leading-6 ${isFrameCountSelected ? 'text-[#17120A]' : 'text-white'}`} {...hookProps(`create-team-text-modality-${modality.toLowerCase()}-frame-count-${frameCount}`)}>
                                          {frameCount}
                                        </Text>
                                      </Pressable>
                                    );
                                  })}
                                </View>
                                <Text className="text-center text-base leading-4 text-text-muted" {...hookProps(`create-team-text-modality-${modality.toLowerCase()}-frame-count-label`)}>
                                  Quantidade de quadros
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>

                    <View className="gap-3" {...hookProps(`create-team-container-modality-${activeWizardModality.toLowerCase()}-config`)}>
                      <View className="gap-2" {...hookProps(`create-team-container-modality-${activeWizardModality.toLowerCase()}-category-summary`)}>
                        <Text className="text-xl font-bold leading-5 text-brand-gold" {...hookProps(`create-team-text-modality-${activeWizardModality.toLowerCase()}-category-summary-label`)}>
                          Categorias
                        </Text>
                        <View className="min-h-[54px] flex-row items-center justify-between gap-3 rounded-lg bg-surface-muted px-3 py-2" {...hookProps(`create-team-card-modality-${activeWizardModality.toLowerCase()}-category-summary`)}>
                          <View className="min-w-0 flex-1 flex-row flex-wrap gap-2">
                            {getConfiguredAgeCategories(draft.modalitySquadConfigs[activeWizardModality]).length ? (
                              getConfiguredAgeCategories(draft.modalitySquadConfigs[activeWizardModality]).map((ageCategory) => (
                                <View className="rounded-full bg-[#111111] px-3 py-1" key={ageCategory} {...hookProps(`create-team-chip-modality-${activeWizardModality.toLowerCase()}-category-${ageCategory.toLowerCase()}`)}>
                                  <Text className="text-lg text-text-subdued">
                                    {getAgeCategoryLabel(ageCategory)}
                                  </Text>
                                </View>
                              ))
                            ) : (
                              <Text className="text-lg leading-5 text-text-muted">
                                Nenhuma categoria configurada.
                              </Text>
                            )}
                          </View>
                          <Pressable
                            accessibilityRole="button"
                            className="h-[42px] min-w-[42px] items-center justify-center rounded-full bg-brand-gold"
                            onPress={() => handleOpenCategoryConfigModal(activeWizardModality)}
                            {...hookProps(`create-team-button-modality-${activeWizardModality.toLowerCase()}-open-category-modal`)}
                          >
                            <Ionicons color="#17120A" name="add-outline" size={24} />
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View className="gap-3" {...hookProps('create-team-container-primary-venue')}>
                    <SectionTitle
                      hookId="create-team-text-primary-venue-title"
                      icon="location-outline"
                      rightSlot={
                        <Pressable
                          accessibilityRole="switch"
                          className={`h-[34px] w-[62px] justify-center rounded-full border px-1 ${draft.hasPrimaryVenue ? 'bg-[#4D3D12]' : 'bg-surface-muted'}`}
                          onPress={handlePrimaryVenueToggle}
                          style={{ borderColor: draft.hasPrimaryVenue ? defaultTheme.color.primary : defaultTheme.border.default }}
                          {...hookProps('create-team-toggle-primary-venue')}
                        >
                          <View className={`h-6 w-6 rounded-full ${draft.hasPrimaryVenue ? 'translate-x-[28px] bg-brand-gold' : 'bg-text-muted'}`} {...hookProps('create-team-toggle-primary-venue-knob')} />
                        </Pressable>
                      }
                      title="Tem quadra principal?"
                    />

                    <Text className="text-base leading-6 text-text-subdued" {...hookProps('create-team-text-primary-venue-helper')}>
                      Isso ajuda a definir a capacidade de mando e pode pre-preencher a localidade.
                    </Text>

                    <Text style={styles.capabilityText} {...hookProps('create-team-text-home-capability')}>
                      Capacidade de mando: {getHomeCapabilityLabel(getHomeCapability(draft.hasPrimaryVenue))}
                    </Text>

                    {draft.hasPrimaryVenue && (
                      <View className="gap-3 rounded-lg border border-stroke-subtle bg-surface-muted p-[14px]" {...hookProps('create-team-card-primary-venue-summary')}>
                        <Text className="text-base font-bold leading-6 text-white" {...hookProps('create-team-text-primary-venue-summary')}>{primaryVenueSummary}</Text>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => setIsPrimaryVenueModalOpen(true)}
                          className="min-h-[48px] items-center justify-center rounded-[16px] border border-brand-gold bg-surface-muted px-4"
                          {...hookProps('create-team-button-open-primary-venue-modal')}
                        >
                          <Text className="text-base font-bold leading-6 text-brand-gold" {...hookProps('create-team-text-open-primary-venue-modal')}>
                            {draft.primaryVenue.name.trim() ? 'Editar quadra principal' : 'Adicionar quadra principal'}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>

                  <View className="gap-3" {...hookProps('create-team-container-location')}>
                    <SectionTitle hookId="create-team-text-location-title" icon="map-outline" title="Localidade do time" />

                    {hasVenueLocation && !isManualLocationEditing ? (
                      <View className="gap-3 rounded-lg border border-stroke-subtle bg-surface-muted p-[14px]" {...hookProps('create-team-card-location-from-venue')}>
                        <Text className="text-base font-bold leading-6 text-white" {...hookProps('create-team-text-location-from-venue-title')}>
                          Usando a localidade da quadra principal
                        </Text>
                        <Text className="text-base leading-6 text-text-subdued" {...hookProps('create-team-text-location-from-venue-summary')}>
                          {primaryVenueLocationSummary}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          className="min-h-[44px] items-center justify-center rounded-[16px] border border-brand-gold bg-surface-muted px-4"
                          onPress={() => setIsManualLocationEditing(true)}
                          {...hookProps('create-team-button-edit-team-location')}
                        >
                          <Text className="text-base font-bold leading-6 text-brand-gold" {...hookProps('create-team-text-edit-team-location')}>
                            Ajustar localidade
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}

                    {shouldShowManualLocationFields && (
                    <View className="gap-3" {...hookProps('create-team-container-location-fields')}>
                      {hasVenueLocation ? (
                        <Text className="text-base leading-6 text-text-subdued" {...hookProps('create-team-text-location-manual-helper')}>
                          A quadra sugere {primaryVenueLocationSummary}. Altere aqui apenas se a localidade do time for outra.
                        </Text>
                      ) : (
                        <Text className="text-base leading-6 text-text-subdued" {...hookProps('create-team-text-location-helper')}>
                          Busque por estado e cidade para definir a base do time.
                        </Text>
                      )}
                      <TextInput
                        autoCapitalize="words"
                        onChangeText={(value) => {
                          updateDraft('regionState', value);
                          updateDraft('regionCity', '');
                          updateDraft('regionZone', '');
                          setLocationCityOptions([]);
                          setLocationDistrictOptions([]);
                          setSelectedDistrictQuery(null);
                        }}
                        placeholder="Estado"
                        placeholderTextColor={defaultTheme.text.muted}
                        className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                        style={DEFAULT_BORDER_STYLE}
                        value={draft.regionState}
                        {...hookProps('create-team-input-region-state')}
                      />
                      {shouldShowStateOptions ? (
                        <View style={styles.inlineSuggestionList} {...hookProps('create-team-container-region-state-suggestions')}>
                          {locationStateOptions.map((stateOption) => (
                            <Pressable
                              accessibilityRole="button"
                              className="flex-row items-center justify-between gap-3 px-3 py-2"
                              key={stateOption.code}
                              onPress={() => handleSelectTeamRegionState(stateOption)}
                              {...hookProps(`create-team-button-region-state-suggestion-${stateOption.code.toLowerCase()}`)}
                            >
                              <Text style={styles.venuePredictionTitle}>{stateOption.name}</Text>
                              <Text style={styles.venuePredictionSubtitle}>{stateOption.code}</Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                      <TextInput
                        autoCapitalize="words"
                        editable={Boolean(draft.regionState.trim())}
                        onChangeText={(value) => {
                          updateDraft('regionCity', value);
                          updateDraft('regionZone', '');
                          setLocationDistrictOptions([]);
                          setSelectedDistrictQuery(null);
                        }}
                        placeholder={draft.regionState.trim() ? 'Cidade' : 'Escolha um estado primeiro'}
                        placeholderTextColor={defaultTheme.text.muted}
                        className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                        style={[DEFAULT_BORDER_STYLE, !draft.regionState.trim() && { opacity: 0.6 }]}
                        value={draft.regionCity}
                        {...hookProps('create-team-input-region-city')}
                      />
                      {isCitySearchLoading ? <Text style={styles.helperTextSmall}>Buscando cidades...</Text> : null}
                      {shouldShowCityOptions ? (
                        <View style={styles.inlineSuggestionList} {...hookProps('create-team-container-region-city-suggestions')}>
                          {locationCityOptions.map((city, index) => (
                            <Pressable
                              accessibilityRole="button"
                              className="px-3 py-2"
                              key={city}
                              onPress={() => handleSelectTeamRegionCity(city)}
                              {...hookProps(`create-team-button-region-city-suggestion-${index}`)}
                            >
                              <Text style={styles.venuePredictionTitle}>{city}</Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                      {locationSearchMessage ? (
                        <Text style={styles.helperTextSmall} {...hookProps('create-team-text-location-search-message')}>
                          {locationSearchMessage}
                        </Text>
                      ) : null}
                      <TextInput
                        autoCapitalize="words"
                        editable={Boolean(draft.regionState.trim() && draft.regionCity.trim())}
                        onChangeText={(value) => {
                          updateDraft('regionZone', value);
                          setSelectedDistrictQuery(null);
                        }}
                        placeholder={draft.regionCity.trim() ? 'Bairro' : 'Escolha uma cidade primeiro'}
                        placeholderTextColor={defaultTheme.text.muted}
                        className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                        style={[DEFAULT_BORDER_STYLE, (!draft.regionState.trim() || !draft.regionCity.trim()) && { opacity: 0.6 }]}
                        value={draft.regionZone}
                        {...hookProps('create-team-input-region-district')}
                      />
                      {isDistrictSearchLoading ? <Text style={styles.helperTextSmall}>Buscando bairros...</Text> : null}
                      {shouldShowDistrictOptions ? (
                        <View style={styles.inlineSuggestionList} {...hookProps('create-team-container-region-district-suggestions')}>
                          {locationDistrictOptions.map((prediction, index) => (
                            <Pressable
                              accessibilityRole="button"
                              className="gap-1 px-3 py-2"
                              key={prediction.placeId}
                              onPress={() => void handleSelectTeamRegionDistrict(prediction)}
                              {...hookProps(`create-team-button-region-district-suggestion-${index}`)}
                            >
                              <Text style={styles.venuePredictionTitle}>{prediction.primaryText}</Text>
                              {prediction.secondaryText ? (
                                <Text style={styles.venuePredictionSubtitle}>{prediction.secondaryText}</Text>
                              ) : null}
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                      {locationDistrictSearchMessage ? (
                        <Text style={styles.helperTextSmall} {...hookProps('create-team-text-location-district-search-message')}>
                          {locationDistrictSearchMessage}
                        </Text>
                      ) : null}
                      {hasVenueLocation ? (
                        <Pressable
                          accessibilityRole="button"
                          className="items-center self-end px-2 py-1"
                          onPress={handleUsePrimaryVenueLocation}
                          {...hookProps('create-team-button-use-primary-venue-location')}
                        >
                          <Text className="text-base font-bold leading-6 text-brand-gold" {...hookProps('create-team-text-use-primary-venue-location')}>
                            Usar localidade da quadra
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  )}
                </View>
                </View>
              )}

              {step === 4 && (
                <View className="gap-5" {...hookProps('create-team-step-social')}>
                  <View className="gap-3" {...hookProps('create-team-container-social')}>
                    <SectionTitle hookId="create-team-text-social-title" icon="share-social-outline" title="Redes sociais" />
                    <Text className="text-base leading-6 text-text-subdued" {...hookProps('create-team-text-social-helper')}>
                      Conecte o perfil principal agora ou deixe para depois. Você pode informar @handle, nome do canal ou URL pública.
                    </Text>
                    <View className="flex-row gap-[10px]" {...hookProps('create-team-container-social-tabs')}>
                      {SOCIAL_TABS.map((tab) => {
                        const isActive = tab.platform === draft.selectedSocialPlatform;

                        return (
                          <Pressable
                            accessibilityRole="button"
                            className="min-h-[68px] flex-1 items-center justify-center rounded-lg border bg-surface-muted px-2 py-[10px]"
                            key={tab.platform}
                            onPress={() => updateDraft('selectedSocialPlatform', tab.platform)}
                            style={{ borderColor: isActive ? defaultTheme.color.primary : defaultTheme.border.default }}
                            {...hookProps(`create-team-button-social-${tab.platform.toLowerCase()}`)}
                          >
                            <View className="items-center justify-center gap-1.5" {...hookProps(`create-team-container-social-${tab.platform.toLowerCase()}`)}>
                              <Ionicons
                                color={isActive ? defaultTheme.text.accent : defaultTheme.text.subdued}
                                name={getSocialPlatformIcon(tab.platform)}
                                size={32}
                                {...hookProps(`create-team-icon-social-${tab.platform.toLowerCase()}`)}
                              />
                              <Text className={`text-base font-bold leading-6 ${isActive ? 'text-brand-gold' : 'text-text-subdued'}`} {...hookProps(`create-team-text-social-${tab.platform.toLowerCase()}`)}>{tab.label}</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View
                      className="gap-3 rounded-lg border bg-surface-muted p-4"
                      style={DEFAULT_BORDER_STYLE}
                      {...hookProps(`create-team-card-social-${draft.selectedSocialPlatform.toLowerCase()}`)}
                    >
                      <View className="flex-row items-center gap-3" {...hookProps(`create-team-container-social-${draft.selectedSocialPlatform.toLowerCase()}-header`)}>
                        <Ionicons
                          color={defaultTheme.color.primary}
                          name={getSocialPlatformIcon(draft.selectedSocialPlatform)}
                          size={22}
                          {...hookProps(`create-team-icon-social-${draft.selectedSocialPlatform.toLowerCase()}-active`)}
                        />
                        <Text
                          className="font-slab text-xl leading-6 text-brand-gold uppercase"
                          {...hookProps(`create-team-title-social-${draft.selectedSocialPlatform.toLowerCase()}`)}
                        >
                          {getSocialPlatformLabel(draft.selectedSocialPlatform)}
                        </Text>
                      </View>

                      <SocialDraftField
                        hookId={`create-team-field-social-handle-${draft.selectedSocialPlatform.toLowerCase()}`}
                        label="Handle ou nome público"
                        onChangeText={(value) => updateSocial(draft.selectedSocialPlatform, { handle: value })}
                        placeholder={`Ex.: @seu${getSocialPlatformLabel(draft.selectedSocialPlatform).toLowerCase()}`}
                        value={selectedSocialDraft.handle}
                      />

                      <SocialDraftField
                        hookId={`create-team-field-social-url-${draft.selectedSocialPlatform.toLowerCase()}`}
                        label="URL pública"
                        onChangeText={(value) => updateSocial(draft.selectedSocialPlatform, { channelUrl: value })}
                        placeholder="https://..."
                        value={selectedSocialDraft.channelUrl}
                      />

                      <View className="gap-2" {...hookProps(`create-team-container-social-${draft.selectedSocialPlatform.toLowerCase()}-status`)}>
                        <Text className="text-base leading-5 text-text-subdued" {...hookProps(`create-team-text-social-${draft.selectedSocialPlatform.toLowerCase()}-status-label`)}>
                          Status da conexão
                        </Text>
                        <View className="self-start rounded-lg border border-brand-gold/70 px-3 py-2" {...hookProps(`create-team-container-social-${draft.selectedSocialPlatform.toLowerCase()}-status-badge`)}>
                          <Text className="text-base text-brand-gold" {...hookProps(`create-team-text-social-${draft.selectedSocialPlatform.toLowerCase()}-status-value`)}>
                            Conexão pendente
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row flex-wrap gap-2" {...hookProps(`create-team-container-social-${draft.selectedSocialPlatform.toLowerCase()}-actions`)}>
                        <SocialActionButton
                          disabled
                          hookId={`create-team-button-social-connect-${draft.selectedSocialPlatform.toLowerCase()}`}
                          label="Conectar conta"
                          variant="primary"
                        />
                        <SocialActionButton
                          disabled
                          hookId={`create-team-button-social-validate-${draft.selectedSocialPlatform.toLowerCase()}`}
                          label="Validar conexão"
                          variant="secondary"
                        />
                        <SocialActionButton
                          hookId={`create-team-button-social-clear-${draft.selectedSocialPlatform.toLowerCase()}`}
                          label="Limpar"
                          onPress={() => updateSocial(draft.selectedSocialPlatform, { channelUrl: '', handle: '', publishEnabled: false })}
                          variant="ghost"
                        />
                      </View>

                      <View className="flex-row items-center justify-between gap-3 opacity-60" {...hookProps(`create-team-toggle-social-${draft.selectedSocialPlatform.toLowerCase()}-container`)}>
                        <Text className="min-w-0 flex-1 text-base leading-6 text-white" {...hookProps(`create-team-text-social-${draft.selectedSocialPlatform.toLowerCase()}-publish`)}>
                          Publicar eventos nesta rede
                        </Text>
                        <ThemeToggle
                          activeColor={defaultTheme.color.primary}
                          inactiveColor={defaultTheme.border.default}
                          onValueChange={() => undefined}
                          value={false}
                        />
                      </View>
                      <Text className="text-[12px] leading-4 text-text-subdued" {...hookProps(`create-team-text-social-${draft.selectedSocialPlatform.toLowerCase()}-publish-help`)}>
                        A conexão oficial e a publicação automática ficam disponíveis depois que o time for criado.
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {errorMessage && <Text className="text-center text-base leading-[18px] text-[#FF7B7B]" {...hookProps('create-team-text-error')}>{errorMessage}</Text>}

              <View className="gap-3" {...hookProps('create-team-container-actions')}>
                {step < TOTAL_STEPS - 1 ? (
                  <>
                    <View className="w-full justify-center items-center mt-5">
                      <Pressable accessibilityRole="button" className="min-h-[54px] w-[200px] items-center justify-center rounded-lg bg-brand-gold px-5" onPress={handleAdvanceStep} {...hookProps('create-team-button-continue')}>
                        <Text className="text-xl font-bold leading-6 text-[#1E1E1E]" {...hookProps('create-team-text-continue')}>Continuar</Text>
                      </Pressable>
                    </View>

                    {step > 0 && (
                      <Pressable accessibilityRole="button" onPress={handleAdvanceStep} style={styles.skipLinkButton} {...hookProps('create-team-button-skip')}>
                        <Text style={styles.skipLinkText} {...hookProps('create-team-text-skip')}>Pular</Text>
                      </Pressable>
                    )}
                  </>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSubmitting}
                    onPress={handleSubmit}
                    className={`min-h-[54px] items-center justify-center rounded-lg bg-brand-gold px-[18px] ${isSubmitting ? 'opacity-65' : ''}`}
                    {...hookProps('create-team-button-submit')}
                  >
                    <Text className="text-[19px] font-bold leading-6 text-[#1E1E1E]" {...hookProps('create-team-text-submit')}>{isSubmitting ? 'Criando...' : 'Concluir'}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          </StepNavigationContainer>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={categoryConfigModalModality !== null}
        onRequestClose={() => setCategoryConfigModalModality(null)}
      >
        <View style={styles.modalBackdrop} className="p-4" {...hookProps('create-team-modal-modality-category-overlay')}>
          {categoryConfigModalModality ? (
            <View className="max-h-[82%] w-full max-w-[420px] gap-4 rounded-xl border bg-surface-card p-4" style={DEFAULT_BORDER_STYLE} {...hookProps(`create-team-modal-modality-${categoryConfigModalModality.toLowerCase()}-categories`)}>
              <View className="flex-row items-start justify-between gap-3">
                <Text className="min-w-0 flex-1 font-slab text-3xl text-brand-gold uppercase" {...hookProps('create-team-modal-modality-category-title')}>
                  {getModalityLabel(categoryConfigModalModality)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  className="h-9 w-9 items-center justify-center rounded-full"
                  onPress={() => setCategoryConfigModalModality(null)}
                  {...hookProps('create-team-button-close-modality-category-modal')}
                >
                  <Ionicons color={defaultTheme.text.muted} name="close-outline" size={24} />
                </Pressable>
              </View>

              <ScrollView contentContainerClassName="gap-3 pb-1" showsVerticalScrollIndicator={false}>
                {SQUAD_AGE_OPTIONS.map((option) => (
                  <CategoryGenderToggleRow
                    ageCategory={option.value}
                    categoryLabel={option.label}
                    config={draft.modalitySquadConfigs[categoryConfigModalModality] ?? buildDefaultModalitySquadConfig()}
                    key={option.value}
                    modality={categoryConfigModalModality}
                    onToggleCategory={handleToggleModalCategory}
                    onToggleGender={handleToggleModalCategoryGender}
                  />
                ))}
              </ScrollView>

              <Pressable
                accessibilityRole="button"
                className="min-h-[52px] items-center justify-center rounded-lg bg-brand-gold px-[18px]"
                onPress={() => setCategoryConfigModalModality(null)}
                {...hookProps('create-team-button-confirm-modality-category-modal')}
              >
                <Text className="text-base font-bold leading-6 text-[#17120A]">
                  Concluir
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>

      <Modal animationType="slide" transparent visible={isPrimaryVenueModalOpen}>
        <View style={styles.modalBackdrop} {...hookProps('create-team-modal-primary-venue-overlay')}>
          <View style={styles.modalCard} {...hookProps('create-team-modal-primary-venue-card')}>
            <Text style={styles.modalTitle} {...hookProps('create-team-modal-primary-venue-title')}>Quadra principal</Text>

            <ScrollView contentContainerStyle={styles.modalContent} {...hookProps('create-team-modal-primary-venue-scroll')}>
              <View style={styles.venueSearchFieldWrap} {...hookProps('create-team-modal-primary-venue-search-field')}>
                <TextInput
                  autoCapitalize="words"
                  onChangeText={(value) => {
                    setSelectedVenueQuery(null);
                    updatePrimaryVenue('name', value);
                  }}
                  placeholder="Nome da quadra"
                  placeholderTextColor={defaultTheme.text.muted}
                  className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                  style={DEFAULT_BORDER_STYLE}
                  value={draft.primaryVenue.name}
                  {...hookProps('create-team-input-primary-venue-name')}
                />
                {(isVenueSearchLoading || isVenueDetailsLoading || venuePredictions.length > 0) && (
                  <View style={styles.venueSearchDropdown} {...hookProps('create-team-container-primary-venue-search-dropdown')}>
                    {isVenueSearchLoading ? <Text style={styles.helperTextSmall} {...hookProps('create-team-text-primary-venue-search-loading')}>Buscando locais...</Text> : null}
                    {isVenueDetailsLoading ? <Text style={styles.helperTextSmall} {...hookProps('create-team-text-primary-venue-details-loading')}>Preenchendo endere?o...</Text> : null}
                    {!isVenueSearchLoading && !isVenueDetailsLoading && venuePredictions.length > 0 ? (
                      <View style={styles.venuePredictionList} {...hookProps('create-team-container-primary-venue-predictions')}>
                        {venuePredictions.map((prediction, index) => (
                          <Pressable
                            accessibilityRole="button"
                            key={prediction.placeId}
                            onPress={() => void handleSelectVenuePrediction(prediction)}
                            {...hookProps(`create-team-button-primary-venue-prediction-${index}`)}
                            style={[
                              styles.venuePredictionItem,
                              index === venuePredictions.length - 1 && styles.venuePredictionItemLast,
                            ]}
                          >
                            <Text style={styles.venuePredictionTitle} {...hookProps(`create-team-text-primary-venue-prediction-title-${index}`)}>{prediction.primaryText}</Text>
                            {prediction.secondaryText ? (
                              <Text style={styles.venuePredictionSubtitle} {...hookProps(`create-team-text-primary-venue-prediction-subtitle-${index}`)}>{prediction.secondaryText}</Text>
                            ) : null}
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                )}
              </View>
              {venueSearchMessage ? <Text style={styles.helperTextSmall} {...hookProps('create-team-text-primary-venue-search-message')}>{venueSearchMessage}</Text> : null}
              <TextInput
                autoCapitalize="words"
                onChangeText={(value) => updatePrimaryVenue('regionState', value)}
                placeholder="Estado"
                placeholderTextColor={defaultTheme.text.muted}
                className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                style={DEFAULT_BORDER_STYLE}
                value={draft.primaryVenue.regionState}
                {...hookProps('create-team-input-primary-venue-region-state')}
              />
              <TextInput
                autoCapitalize="words"
                onChangeText={(value) => updatePrimaryVenue('regionCity', value)}
                placeholder="Cidade"
                placeholderTextColor={defaultTheme.text.muted}
                className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                style={DEFAULT_BORDER_STYLE}
                value={draft.primaryVenue.regionCity}
                {...hookProps('create-team-input-primary-venue-region-city')}
              />
              <TextInput
                autoCapitalize="words"
                onChangeText={(value) => updatePrimaryVenue('addressLine', value)}
                placeholder="Endere?o"
                placeholderTextColor={defaultTheme.text.muted}
                className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                style={DEFAULT_BORDER_STYLE}
                value={draft.primaryVenue.addressLine}
                {...hookProps('create-team-input-primary-venue-address-line')}
              />
              <TextInput
                onChangeText={(value) => updatePrimaryVenue('addressNumber', value)}
                placeholder="N?mero"
                placeholderTextColor={defaultTheme.text.muted}
                className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                style={DEFAULT_BORDER_STYLE}
                value={draft.primaryVenue.addressNumber}
                {...hookProps('create-team-input-primary-venue-address-number')}
              />
              <TextInput
                autoCapitalize="words"
                onChangeText={(value) => updatePrimaryVenue('addressDistrict', value)}
                placeholder="Bairro"
                placeholderTextColor={defaultTheme.text.muted}
                className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                style={DEFAULT_BORDER_STYLE}
                value={draft.primaryVenue.addressDistrict}
                {...hookProps('create-team-input-primary-venue-address-district')}
              />
              <TextInput
                onChangeText={(value) => updatePrimaryVenue('postalCode', value)}
                placeholder="CEP"
                placeholderTextColor={defaultTheme.text.muted}
                className="min-h-[50px] rounded-lg border bg-surface-muted px-4 text-base leading-6 text-white"
                style={DEFAULT_BORDER_STYLE}
                value={draft.primaryVenue.postalCode}
                {...hookProps('create-team-input-primary-venue-postal-code')}
              />
            </ScrollView>

            <View style={styles.modalActions} {...hookProps('create-team-modal-primary-venue-actions')}>
              <Pressable accessibilityRole="button" onPress={handleSavePrimaryVenue} style={styles.primaryButton} {...hookProps('create-team-button-save-primary-venue')}>
                <Text style={styles.primaryButtonText} {...hookProps('create-team-text-save-primary-venue')}>Salvar quadra</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setIsPrimaryVenueModalOpen(false)} style={styles.ghostButton} {...hookProps('create-team-button-cancel-primary-venue')}>
                <Text style={styles.ghostButtonText} {...hookProps('create-team-text-cancel-primary-venue')}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ColorPickerModal
        hookId="create-team-color-picker"
        onApply={handleApplyColorSelection}
        onChange={setColorDraftValue}
        onClose={handleCloseColorPicker}
        showHexInput
        value={colorDraftValue}
        visible={activeColorField !== null}
      />
    </View>
  );
}

function buildPayload(draft: WizardDraft): CreateTeamPayload {
  const payload: CreateTeamPayload = {
    name: draft.name.trim(),
  };

  if (draft.crestUploadToken.trim()) {
    payload.crest_upload_token = draft.crestUploadToken.trim();
  }

  if (draft.foundedYear.trim()) {
    payload.founded_year = Number(draft.foundedYear.trim());
  }

  if (draft.foundedMonth.trim()) {
    payload.founded_month = Number(draft.foundedMonth.trim());
  }

  if (draft.foundedDay.trim()) {
    payload.founded_day = Number(draft.foundedDay.trim());
  }

  if (draft.firstColor.trim()) {
    payload.first_color = draft.firstColor.trim();
  }

  if (draft.secondColor.trim()) {
    payload.second_color = draft.secondColor.trim();
  }

  if (draft.thirdColor.trim()) {
    payload.third_color = draft.thirdColor.trim();
  }

  const configuredModalities = getConfiguredModalities(draft.modalitySquadConfigs);
  if (configuredModalities.length) {
    payload.modalities = configuredModalities;
    payload.modality_frame_counts = configuredModalities.reduce<NonNullable<CreateTeamPayload['modality_frame_counts']>>(
      (counts, modality) => ({
        ...counts,
        [modality]: draft.modalityFrameCounts[modality],
      }),
      {},
    );
    payload.squad_configurations = buildTeamSquadConfigurationPayloads(configuredModalities, draft.modalitySquadConfigs);
  }

  if (draft.regionState.trim()) {
    payload.region_state = draft.regionState.trim();
  }

  if (draft.regionCity.trim()) {
    payload.region_city = draft.regionCity.trim();
  }

  if (draft.regionZone.trim()) {
    payload.region_district = draft.regionZone.trim();
    payload.region_zone = draft.regionZone.trim();
  }

  if (draft.latitude !== null && draft.longitude !== null) {
    payload.latitude = draft.latitude;
    payload.longitude = draft.longitude;
    payload.geocode_precision = draft.geocodePrecision;
  }

  payload.home_match_capability = getHomeCapability(draft.hasPrimaryVenue);

  const socialAccounts = buildSocialAccounts(draft);
  if (socialAccounts.length) {
    payload.social_accounts = socialAccounts;
  }

  if (draft.hasPrimaryVenue && draft.primaryVenue.name.trim()) {
    payload.primary_venue = {
      name: draft.primaryVenue.name.trim(),
      region_state: draft.primaryVenue.regionState.trim() || null,
      region_city: draft.primaryVenue.regionCity.trim() || null,
      region_zone: draft.primaryVenue.addressDistrict.trim() || draft.primaryVenue.regionZone.trim() || null,
      address_line: draft.primaryVenue.addressLine.trim() || null,
      address_number: draft.primaryVenue.addressNumber.trim() || null,
      address_district: draft.primaryVenue.addressDistrict.trim() || null,
      latitude: draft.primaryVenue.latitude,
      longitude: draft.primaryVenue.longitude,
      postal_code: draft.primaryVenue.postalCode.trim() || null,
    };
  }

  return payload;
}

function buildSocialAccounts(draft: WizardDraft): NonNullable<CreateTeamPayload['social_accounts']> {
  const accounts: NonNullable<CreateTeamPayload['social_accounts']> = [];

  SOCIAL_TABS.forEach(({ platform }) => {
    const socialDraft = draft.socialAccounts[platform];
    const handle = socialDraft.handle.trim();
    const channelUrl = socialDraft.channelUrl.trim();

    if (!handle && !channelUrl) {
      return;
    }

    accounts.push({
      channel_url: channelUrl || null,
      handle: handle || null,
      platform,
    });
  });

  return accounts;
}

function getHomeCapability(hasPrimaryVenue: boolean): HomeMatchCapability {
  return hasPrimaryVenue ? 'HAS_HOME_VENUE' : 'NO_HOME_VENUE';
}

function buildInitialSocialAccounts(): Record<SocialPlatform, SocialAccountDraft> {
  return SOCIAL_TABS.reduce<Record<SocialPlatform, SocialAccountDraft>>((accounts, { platform }) => {
    accounts[platform] = {
      channelUrl: '',
      handle: '',
      publishEnabled: false,
    };

    return accounts;
  }, {} as Record<SocialPlatform, SocialAccountDraft>);
}

function getHomeCapabilityLabel(value: HomeMatchCapability) {
  if (value === 'HAS_HOME_VENUE') {
    return 'tem mando definido';
  }

  if (value === 'NO_HOME_VENUE') {
    return 'sem quadra principal por enquanto';
  }

  return 'a definir';
}

function hasPrimaryVenueLocation(draft: WizardDraft) {
  if (!draft.hasPrimaryVenue) {
    return false;
  }

  return Boolean(
    draft.primaryVenue.regionState.trim() ||
      draft.primaryVenue.regionCity.trim() ||
      draft.primaryVenue.addressDistrict.trim(),
  );
}

function buildLocationSummary({
  city,
  district,
  state,
}: {
  city: string;
  district: string;
  state: string;
}) {
  const cityState = [city.trim(), state.trim()].filter(Boolean).join(' - ');

  return [cityState, district.trim()].filter(Boolean).join(' - ') || 'Localidade ainda nao definida.';
}

function SocialDraftField({
  hookId,
  label,
  onChangeText,
  placeholder,
  value,
}: {
  hookId: string;
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <View className="gap-2" {...hookProps(`${hookId}-container`)}>
      <Text className="text-base font-bold leading-5 text-brand-gold" {...hookProps(`${hookId}-label`)}>
        {label}
      </Text>
      <TextInput
        autoCapitalize="none"
        className="min-h-[50px] rounded-lg border bg-surface-card px-4 text-base leading-6 text-white"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={defaultTheme.text.muted}
        style={DEFAULT_BORDER_STYLE}
        value={value}
        {...hookProps(hookId)}
      />
    </View>
  );
}

function SocialActionButton({
  disabled = false,
  hookId,
  label,
  onPress,
  variant,
}: {
  disabled?: boolean;
  hookId: string;
  label: string;
  onPress?: () => void;
  variant: 'ghost' | 'primary' | 'secondary';
}) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';

  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[42px] items-center justify-center rounded-lg px-3 py-2"
      disabled={disabled || !onPress}
      onPress={onPress}
      style={{
        backgroundColor: isPrimary ? defaultTheme.color.primary : isSecondary ? defaultTheme.surface.card : 'transparent',
        borderColor: isPrimary ? defaultTheme.color.primary : defaultTheme.border.default,
        borderWidth: isPrimary ? 0 : 1,
        opacity: disabled || !onPress ? 0.55 : 1,
      }}
      {...hookProps(hookId)}
    >
      <Text
        className="text-base font-bold leading-[18px]"
        style={{ color: isPrimary ? '#17120A' : defaultTheme.text.body }}
        {...hookProps(`${hookId}-text`)}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function CategoryGenderToggleRow({
  ageCategory,
  categoryLabel,
  config,
  modality,
  onToggleCategory,
  onToggleGender,
}: {
  ageCategory: TeamSquadAgeCategory;
  categoryLabel: string;
  config: ModalitySquadConfig;
  modality: SportModality;
  onToggleCategory: (modality: SportModality, ageCategory: TeamSquadAgeCategory, value: boolean) => void;
  onToggleGender: (
    modality: SportModality,
    ageCategory: TeamSquadAgeCategory,
    genderCategory: TeamSquadGenderCategory,
    value: boolean,
  ) => void;
}) {
  const selectedGenders = config.categories[ageCategory] ?? [];
  const isCategoryActive = selectedGenders.length > 0;

  return (
    <View
      className={`gap-3 rounded-lg border p-3 ${isCategoryActive ? 'bg-surface-muted' : 'bg-transparent'}`}
      style={{ borderColor: defaultTheme.border.default }}
      {...hookProps(`create-team-category-gender-row-${modality.toLowerCase()}-${ageCategory.toLowerCase()}`)}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="min-w-0 flex-1 text-xl leading-7 text-white uppercase">
          {categoryLabel}
        </Text>
        <ThemeToggle
          activeColor={defaultTheme.color.primary}
          inactiveColor={defaultTheme.border.default}
          hookId={`create-team-toggle-category-${modality.toLowerCase()}-${ageCategory.toLowerCase()}`}
          onValueChange={(value) => onToggleCategory(modality, ageCategory, value)}
          value={isCategoryActive}
        />
      </View>

      {isCategoryActive ? (
        <View className="flex-row gap-3 border-t pt-3" style={DEFAULT_BORDER_STYLE}>
          {SQUAD_GENDER_OPTIONS.map((option) => {
            const isGenderActive = selectedGenders.includes(option.value);

            return (
              <View className="min-w-0 flex-1 flex-row items-center justify-between gap-2" key={option.value}>
                <Text className="min-w-0 flex-1 text-lg leading-6 text-text-subdued">
                  {option.value === 'MALE' ? 'Masculino' : 'Feminino'}
                </Text>
                <ThemeToggle
                  activeColor={defaultTheme.color.primary}
                  inactiveColor={defaultTheme.border.default}
                  hookId={`create-team-toggle-category-${modality.toLowerCase()}-${ageCategory.toLowerCase()}-gender-${option.value.toLowerCase()}`}
                  onValueChange={(value) => onToggleGender(modality, ageCategory, option.value, value)}
                  value={isGenderActive}
                />
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function SectionTitle({
  centered = false,
  hookId,
  icon,
  rightSlot,
  title,
}: {
  centered?: boolean;
  hookId?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  rightSlot?: React.ReactNode;
  title: string;
}) {
  return (
    <View
      className={`flex-row items-start justify-center gap-3 ${centered ? 'justify-center' : ''}`}
      {...(hookId ? hookProps(`${hookId}-row`) : {})}
    >
      <View className={`min-w-0 flex-1 flex-row items-start gap-2 ${centered && !rightSlot ? 'justify-start' : ''}`}>
        <Ionicons color={defaultTheme.color.primary} name={icon} size={26} style={{ marginTop: 2 }} />
        <Text
          className={`min-w-0 flex-1 flex-wrap font-slab text-3xl text-brand-gold uppercase`}
          {...(hookId ? hookProps(hookId) : {})}
        >
          {title}
        </Text>
      </View>
      {rightSlot ? <View className="shrink-0">{rightSlot}</View> : null}
    </View>
  );
}

function buildDefaultModalitySquadConfig(): ModalitySquadConfig {
  return {
    categories: {
      ADULT: ['MALE'],
    },
  };
}

function syncDraftModalitiesFromConfigs(draft: WizardDraft): WizardDraft {
  const configuredModalities = getConfiguredModalities(draft.modalitySquadConfigs);
  const nextFrameCounts = configuredModalities.reduce<WizardDraft['modalityFrameCounts']>((counts, modality) => {
    if (draft.modalityFrameCounts[modality]) {
      counts[modality] = draft.modalityFrameCounts[modality];
    }

    return counts;
  }, {});

  return {
    ...draft,
    modalityFrameCounts: nextFrameCounts,
    modalities: configuredModalities,
  };
}

function getConfiguredModalities(configs: Partial<Record<SportModality, ModalitySquadConfig>>): SportModality[] {
  return MODALITY_OPTIONS.filter((modality) => isModalityConfigured(configs[modality]));
}

function isModalityConfigured(config?: ModalitySquadConfig) {
  return getConfiguredAgeCategories(config).length > 0;
}

function getConfiguredAgeCategories(config?: ModalitySquadConfig): TeamSquadAgeCategory[] {
  if (!config) {
    return [];
  }

  return SQUAD_AGE_OPTIONS
    .map((option) => option.value)
    .filter((ageCategory) => (config.categories[ageCategory] ?? []).length > 0);
}

function buildTeamSquadConfigurationPayloads(
  modalities: SportModality[],
  configs: Partial<Record<SportModality, ModalitySquadConfig>>,
): TeamSquadConfigurationPayload[] {
  return modalities.map((modality) => {
    const config = configs[modality] ?? buildDefaultModalitySquadConfig();

    return {
      categories: getConfiguredAgeCategories(config).map((ageCategory) => ({
        ageCategory,
        genderCategories: config.categories[ageCategory] ?? [],
      })),
      modality,
    };
  });
}

function uniqueValues<TValue extends string>(values: TValue[]): TValue[] {
  return Array.from(new Set(values));
}

function sanitizeNumericInput(value: string, maxLength: number) {
  return value.replace(/\D/g, '').slice(0, maxLength);
}

function formatPartialDateSegment(value: string) {
  const sanitized = sanitizeNumericInput(value, 2);
  if (!sanitized) {
    return '';
  }

  return sanitized.length === 1 ? `0${sanitized}` : sanitized;
}

function getFoundationValidationError(draft: WizardDraft) {
  const day = draft.foundedDay.trim();
  const month = draft.foundedMonth.trim();
  const year = draft.foundedYear.trim();

  if (!day && !month && !year) {
    return null;
  }

  if (!year) {
    return 'Para informar a data de fundação, preencha ao menos o ano.';
  }

  if (day && !month) {
    return 'Para informar o dia de fundação, preencha também o mês.';
  }

  const dayNumber = day ? Number(day) : null;
  const monthNumber = month ? Number(month) : null;
  const yearNumber = Number(year);

  if (!Number.isInteger(yearNumber) || year.length !== 4 || yearNumber < 1800 || yearNumber > 2100) {
    return 'Informe um ano de fundação válido com 4 dígitos.';
  }

  if (monthNumber !== null && (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12)) {
    return 'Informe um mês de fundação válido entre 1 e 12.';
  }

  if (dayNumber !== null && (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 31)) {
    return 'Informe um dia de fundação válido entre 1 e 31.';
  }

  return null;
}

function renderColorPreview({
  hookId,
  label,
  onPress,
  value,
}: {
  hookId: string;
  label: string;
  onPress: () => void;
  value: string;
}) {
  const normalized = normalizeHexColor(value) ?? '';
  const backgroundColor = normalized || defaultTheme.surface.input;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="h-12 w-12 items-center justify-center overflow-hidden rounded-full border"
      onPress={onPress}
      {...hookProps(hookId)}
      style={{
        backgroundColor,
        borderColor: normalized ? defaultTheme.border.emphasis : defaultTheme.border.default,
      }}
    >
      {!normalized ? <View pointerEvents="none" className="h-[3px] w-[72px] -rotate-45 bg-[#D72638]" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capabilityText: {
    color: defaultTheme.text.subdued,
    fontSize: typography.textStyles.fieldHint.fontSize,
    lineHeight: typography.textStyles.fieldHint.lineHeight,
  },
  chooserActions: {
    gap: 10,
    marginTop: 18,
  },
  chooserCard: {
    backgroundColor: defaultTheme.surface.card,
    borderColor: defaultTheme.border.default,
    borderRadius: 24,
    borderWidth: 1,
    marginHorizontal: 20,
    padding: 20,
  },
  chooserTitle: {
    color: defaultTheme.text.heading,
    fontFamily: typography.families.brandDisplayAlt,
    fontSize: typography.textStyles.headingLg.fontSize,
    fontWeight: typography.textStyles.headingLg.fontWeight,
    lineHeight: typography.textStyles.headingLg.lineHeight,
    textTransform: 'uppercase',
  },
  colorPickerGrid: {
    gap: 0,
    paddingVertical: 0,
    width: '100%',
  },
  colorPickerPanel: {
    backgroundColor: '#0F0F0F',
    borderColor: defaultTheme.border.emphasis,
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 16,
    overflow: 'hidden',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  colorHexInput: {
    fontSize: typography.textStyles.fieldHint.fontSize,
    lineHeight: typography.textStyles.input.lineHeight,
    marginTop: 12,
  },
  colorPickerRow: {
    flexDirection: 'row',
    gap: 0,
    width: '100%',
  },
  colorPickerEmptyDiagonal: {
    backgroundColor: '#D72638',
    height: 2,
    transform: [{ rotate: '-45deg' }],
    width: 34,
  },
  colorPickerEmptySwatch: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  colorPickerSwatch: {
    borderColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    flex: 1,
    height: 22,
    minWidth: 0,
  },
  colorPickerSwatchActive: {
    borderColor: defaultTheme.text.body,
    borderWidth: 2,
    transform: [{ scale: 1.04 }],
  },
  ghostButton: {
    alignItems: 'center',
    borderColor: defaultTheme.border.emphasis,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 18,
  },
  ghostButtonText: {
    color: defaultTheme.text.accent,
    fontSize: components.button.ghost.textStyle.fontSize,
    fontWeight: components.button.ghost.textStyle.fontWeight,
    lineHeight: components.button.ghost.textStyle.lineHeight,
  },
  helperTextSmall: {
    color: defaultTheme.text.subdued,
    fontSize: typography.textStyles.fieldHint.fontSize,
    lineHeight: typography.textStyles.fieldHint.lineHeight,
  },
  input: {
    backgroundColor: defaultTheme.surface.input,
    borderColor: defaultTheme.border.default,
    borderRadius: 18,
    borderWidth: 1,
    color: defaultTheme.text.body,
    fontSize: typography.textStyles.fieldHint.fontSize,
    lineHeight: typography.textStyles.input.lineHeight,
    minHeight: 50,
    paddingHorizontal: 16,
  },
  inlineSuggestionList: {
    backgroundColor: defaultTheme.surface.input,
    borderColor: defaultTheme.border.default,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalActions: {
    gap: 10,
    marginTop: 18,
  },
  modalBackdrop: {
    backgroundColor: defaultTheme.background.overlay,
    flex: 1,
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: defaultTheme.surface.card,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginHorizontal: 16,
    maxHeight: '88%',
    padding: 22,
  },
  modalContent: {
    gap: 12,
    overflow: 'visible',
    paddingTop: 18,
  },
  modalTitle: {
    color: defaultTheme.text.accent,
    fontFamily: typography.families.brandDisplayAlt,
    fontSize: typography.textStyles.headingLg.fontSize,
    fontWeight: typography.textStyles.headingLg.fontWeight,
    lineHeight: typography.textStyles.headingLg.lineHeight,
    textTransform: 'uppercase',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: defaultTheme.surface.primaryAction,
    borderRadius: 18,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: components.button.primary.textColor,
    fontSize: components.button.primary.textStyle.fontSize,
    fontWeight: components.button.primary.textStyle.fontWeight,
    lineHeight: components.button.primary.textStyle.lineHeight,
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: defaultTheme.surface.secondaryAction,
    borderColor: defaultTheme.border.emphasis,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: defaultTheme.text.accent,
    fontSize: components.button.secondary.textStyle.fontSize,
    fontWeight: components.button.secondary.textStyle.fontWeight,
    lineHeight: components.button.secondary.textStyle.lineHeight,
  },
  skipLinkButton: {
    alignItems: 'flex-end',
    alignSelf: 'stretch',
    paddingTop: 2,
  },
  skipLinkText: {
    color: defaultTheme.text.accent,
    fontSize: typography.textStyles.fieldHint.fontSize,
    fontWeight: '700',
    lineHeight: typography.textStyles.fieldHint.lineHeight,
    textAlign: 'right',
  },
  venuePredictionItem: {
    borderBottomColor: defaultTheme.border.subtle,
    borderBottomWidth: 1,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  venuePredictionItemLast: {
    borderBottomWidth: 0,
  },
  venuePredictionList: {
    backgroundColor: defaultTheme.surface.input,
    borderColor: defaultTheme.border.default,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  venuePredictionSubtitle: {
    color: defaultTheme.text.muted,
    fontSize: typography.textStyles.fieldHint.fontSize,
    lineHeight: typography.textStyles.fieldHint.lineHeight,
  },
  venuePredictionTitle: {
    color: defaultTheme.text.body,
    fontSize: typography.textStyles.body.fontSize,
    fontWeight: '700',
    lineHeight: typography.textStyles.body.lineHeight,
  },
  venueSearchDropdown: {
    gap: 10,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 56,
    zIndex: 12,
  },
  venueSearchFieldWrap: {
    minHeight: 50,
    overflow: 'visible',
    position: 'relative',
    zIndex: 12,
  },
});
