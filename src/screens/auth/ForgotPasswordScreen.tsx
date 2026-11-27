import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Mail } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useAuth } from '../../store/authStore';
import { useTheme } from '../../theme/ThemeContext';
import { isSupabaseConfigured } from '../../config';
import { AuthLayout, ErrorText } from './AuthLayout';
import { isEmail } from './validators';

export const ForgotPasswordScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reset = useAuth(s => s.resetPassword);
  const [email, setEmail] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!isEmail(email)) return setErr(t('validation.email'));
    if (!isSupabaseConfigured) return setErr(t('auth.notConfigured'));
    setLoading(true);
    const e = await reset(email);
    setLoading(false);
    setErr(e);
    setOk(!e);
  };

  return (
    <AuthLayout title={t('auth.resetTitle')} subtitle={t('auth.resetSub')}>
      <ErrorText text={err} />
      {ok ? <Text style={{ color: colors.success, fontWeight: '600', marginBottom: 14 }}>{t('auth.linkSent')}</Text> : null}
      <TextField label={t('common.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" icon={<Mail size={18} color={colors.textMuted} />} />
      <Button title={t('auth.sendLink')} onPress={submit} loading={loading} />
      <Pressable onPress={() => navigation.goBack()} style={{ alignSelf: 'center', marginTop: 22 }}>
        <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('auth.backToSignIn')}</Text>
      </Pressable>
    </AuthLayout>
  );
};
