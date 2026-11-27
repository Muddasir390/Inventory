import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Lock, Mail } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useAuth } from '../../store/authStore';
import { useTheme } from '../../theme/ThemeContext';
import { isSupabaseConfigured } from '../../config';
import { AuthLayout, ErrorText } from './AuthLayout';
import { isEmail } from './validators';

export const LoginScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const signIn = useAuth(s => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const e: typeof errors = {};
    if (!isEmail(email)) e.email = t('validation.email');
    if (!password) e.password = t('validation.required');
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!isSupabaseConfigured) return setServerError(t('auth.notConfigured'));
    setLoading(true);
    setServerError(await signIn(email, password));
    setLoading(false);
  };

  return (
    <AuthLayout title={t('auth.welcomeBack')} subtitle={t('auth.signInSub')}>
      <ErrorText text={serverError} />
      <TextField
        label={t('common.email')}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        keyboardType="email-address"
        icon={<Mail size={18} color={colors.textMuted} />}
      />
      <TextField
        label={t('common.password')}
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        icon={<Lock size={18} color={colors.textMuted} />}
      />
      <Pressable
        onPress={() => navigation.navigate('Forgot')}
        style={{ alignSelf: 'flex-end', marginBottom: 18 }}>
        <Text style={{ color: colors.primary, fontWeight: '600' }}>
          {t('auth.forgot')}
        </Text>
      </Pressable>
      <Button title={t('auth.signIn')} onPress={submit} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 22, gap: 6 }}>
        <Text style={{ color: colors.textMuted }}>{t('auth.noAccount')}</Text>
        <Pressable onPress={() => navigation.navigate('Signup')}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>
            {t('auth.signUp')}
          </Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
};
