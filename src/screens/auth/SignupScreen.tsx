import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Lock, Mail, Store, User } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useAuth } from '../../store/authStore';
import { useTheme } from '../../theme/ThemeContext';
import { isSupabaseConfigured } from '../../config';
import { AuthLayout, ErrorText } from './AuthLayout';
import { isEmail } from './validators';

export const SignupScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const signUp = useAuth(s => s.signUp);
  const [f, setF] = useState({
    ownerName: '',
    shopName: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF(p => ({ ...p, [k]: v }));
  const icon = (I: any) => <I size={18} color={colors.textMuted} />;

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!f.ownerName.trim()) e.ownerName = t('validation.required');
    if (!f.shopName.trim()) e.shopName = t('validation.required');
    if (!isEmail(f.email)) e.email = t('validation.email');
    if (f.password.length < 6) e.password = t('validation.passwordShort');
    if (f.confirm !== f.password) e.confirm = t('validation.passwordMatch');
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!isSupabaseConfigured) return setServerError(t('auth.notConfigured'));
    setLoading(true);
    setServerError(null);
    const res = await signUp(f);
    setLoading(false);
    if (res.error) setServerError(res.error);
    else if (res.needsConfirm) setInfo(t('auth.checkEmail'));
  };

  return (
    <AuthLayout title={t('auth.createAccount')} subtitle={t('auth.signUpSub')}>
      <ErrorText text={serverError} />
      {info ? (
        <View style={{ backgroundColor: 'rgba(16,185,129,0.14)', padding: 12, borderRadius: 10, marginBottom: 14 }}>
          <Text style={{ color: colors.success, fontWeight: '600' }}>{info}</Text>
        </View>
      ) : null}
      <TextField label={t('auth.ownerName')} value={f.ownerName} onChangeText={set('ownerName')} error={errors.ownerName} icon={icon(User)} />
      <TextField label={t('auth.shopName')} value={f.shopName} onChangeText={set('shopName')} error={errors.shopName} icon={icon(Store)} />
      <TextField label={t('common.email')} value={f.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" keyboardType="email-address" icon={icon(Mail)} />
      <TextField label={t('common.password')} value={f.password} onChangeText={set('password')} error={errors.password} secureTextEntry icon={icon(Lock)} />
      <TextField label={t('auth.confirmPassword')} value={f.confirm} onChangeText={set('confirm')} error={errors.confirm} secureTextEntry icon={icon(Lock)} />
      <Button title={t('auth.signUp')} onPress={submit} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 22, gap: 6 }}>
        <Text style={{ color: colors.textMuted }}>{t('auth.haveAccount')}</Text>
        <Pressable onPress={() => navigation.navigate('Login')}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('auth.signIn')}</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
};
