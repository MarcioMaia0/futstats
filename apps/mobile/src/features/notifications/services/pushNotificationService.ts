import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '../../../lib/supabase';

type PushTokenRegistrationResult = {
  enabled?: boolean;
  push_token_id?: string;
};

let currentExpoPushToken: string | null = null;

export function configurePushNotificationBehavior() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function addPushNotificationResponseListener(onActionUrl: (actionUrl: string | null) => void) {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data ?? {};
    const actionUrl = typeof data.action_url === 'string' && data.action_url.trim().length ? data.action_url : null;
    onActionUrl(actionUrl);
  });
}

export async function registerPushNotificationsForCurrentUser() {
  if (Platform.OS === 'web' || !Device.isDevice) {
    return null;
  }

  await configureAndroidNotificationChannel();

  const permissionStatus = await ensureNotificationPermission();
  if (permissionStatus !== 'granted') {
    return null;
  }

  const projectId = resolveExpoProjectId();
  const tokenResult = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  const token = tokenResult.data;

  if (!token) {
    return null;
  }

  const { data, error } = await supabase.rpc('upsert_my_push_token', {
    p_payload: {
      app_version: Constants.expoConfig?.version ?? null,
      platform: resolvePlatform(),
      provider: 'EXPO',
      token,
    },
  });

  if (error) {
    throw error;
  }

  currentExpoPushToken = token;
  return data as PushTokenRegistrationResult | null;
}

export async function disableCurrentDevicePushToken(reason = 'USER_DISABLED') {
  if (!currentExpoPushToken) {
    return;
  }

  const { error } = await supabase.rpc('disable_my_push_token', {
    p_reason: reason,
    p_token: currentExpoPushToken,
  });

  if (error) {
    throw error;
  }

  currentExpoPushToken = null;
}

async function configureAndroidNotificationChannel() {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync('default', {
    importance: Notifications.AndroidImportance.HIGH,
    name: 'Notificacoes',
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
  });
}

async function ensureNotificationPermission() {
  const currentPermissions = await Notifications.getPermissionsAsync();
  if (currentPermissions.status === 'granted') {
    return currentPermissions.status;
  }

  const requestedPermissions = await Notifications.requestPermissionsAsync();
  return requestedPermissions.status;
}

function resolveExpoProjectId() {
  return Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId ?? null;
}

function resolvePlatform() {
  if (Platform.OS === 'ios') {
    return 'IOS';
  }

  if (Platform.OS === 'android') {
    return 'ANDROID';
  }

  if (Platform.OS === 'web') {
    return 'WEB';
  }

  return 'UNKNOWN';
}
