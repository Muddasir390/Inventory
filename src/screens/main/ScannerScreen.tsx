import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission, useCodeScanner } from 'react-native-vision-camera';
import { useTranslation } from 'react-i18next';
import { Check, Minus, PackagePlus, Plus, ScanLine, ShoppingCart, Trash2, X } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { findByBarcode } from '../../data/api';
import { Product } from '../../data/types';
import { useCart } from '../../store/cartStore';
import { useScan } from '../../store/scanStore';
import { useTheme } from '../../theme/ThemeContext';
import { useShop } from '../../store/shopStore';
import { Button } from '../../components/Button';
import { QuickStockModal } from '../../components/QuickStockModal';
import { computeTotals } from '../../utils/calc';
import { money, unitOf } from '../../utils/format';

type Pending = { code: string; product: Product | null };

export const ScannerScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const mode: 'sell' | 'form' | 'lookup' = route.params.mode;
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission } = useCameraPermission();
  const [pending, setPending] = useState<Pending | null>(null); // scanned item awaiting an action
  const [qty, setQty] = useState(1);
  const [stockFor, setStockFor] = useState<Product | null>(null);
  const [billOpen, setBillOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const busy = useRef(false);
  const add = useCart(s => s.add);
  const setQtyOf = useCart(s => s.setQty);
  const remove = useCart(s => s.remove);
  const items = useCart(s => s.items);
  const dType = useCart(s => s.discountType);
  const dVal = useCart(s => s.discountValue);
  const taxPct = useShop(s => s.shop?.tax_percent ?? 0);
  const setScan = useScan(s => s.set);

  useEffect(() => {
    if (!hasPermission) requestPermission();
  }, [hasPermission, requestPermission]);

  const inCart = (id?: string) => items.find(i => i.product.id === id)?.qty ?? 0;
  // The camera only runs when nothing is waiting for the user: one scan = one action.
  const paused = !!pending || !!stockFor || billOpen;

  const resume = useCallback(() => {
    setPending(null);
    setQty(1);
    setTimeout(() => {
      busy.current = false;
    }, 400);
  }, []);

  const handle = useCallback(
    async (code: string) => {
      if (busy.current) return;
      busy.current = true;
      try {
        if (mode === 'form') {
          setScan(code);
          navigation.goBack();
          return;
        }
        const p = await findByBarcode(code);
        if (mode === 'lookup' && p) {
          navigation.replace('ProductDetail', { id: p.id, fromScan: true });
          return;
        }
        setQty(1);
        setPending({ code, product: p });
      } catch (e: any) {
        busy.current = false;
        setToast(e.message);
        setTimeout(() => setToast(null), 2500);
      }
    },
    [mode, navigation, setScan],
  );

  const scanner = useCodeScanner({
    codeTypes: ['ean-13', 'ean-8', 'upc-a', 'upc-e', 'code-128', 'code-39', 'code-93', 'itf', 'codabar', 'qr'],
    onCodeScanned: codes => {
      if (codes[0]?.value) handle(codes[0].value);
    },
  });

  const confirmAdd = () => {
    const p = pending?.product;
    if (!p) return;
    let added = 0;
    for (let i = 0; i < qty; i++) if (add(p)) added++; else break;
    const now = useCart.getState().items.find(i => i.product.id === p.id)?.qty ?? 0;
    setToast(added ? `${p.name}  ×${now}` : `${p.name}: ${t('stock.onlyLeft', { n: p.stock })}`);
    setTimeout(() => setToast(null), 1600);
    resume();
  };

  if (!hasPermission || !device) {
    return (
      <View style={[styles.center, styles.black]}>
        <Text style={styles.centerTxt}>{!hasPermission ? t('scan.permission') : t('scan.noCamera')}</Text>
        {!hasPermission ? (
          <View style={styles.btnW}>
            <Button title={t('scan.openSettings')} onPress={() => Linking.openSettings()} />
          </View>
        ) : null}
        <Pressable onPress={() => navigation.goBack()} style={styles.mt}>
          <Text style={styles.white}>{t('common.cancel')}</Text>
        </Pressable>
      </View>
    );
  }

  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = computeTotals(
    items.map(i => ({ qty: i.qty, unit_price: i.product.sale_price, discount: i.discount })),
    dType, dVal, taxPct,
  ).total;
  const p = pending?.product ?? null;
  const room = p ? Math.max(0, p.stock - inCart(p.id)) : 0;

  return (
    <View style={[styles.flex, styles.black]}>
      <Camera style={StyleSheet.absoluteFill} device={device} isActive={!paused} codeScanner={scanner} />
      <View style={[StyleSheet.absoluteFill, styles.frameWrap]} pointerEvents="none">
        <View style={[styles.frame, paused && { borderColor: 'rgba(255,255,255,0.3)' }]} />
        <Text style={styles.hint}>{mode === 'lookup' ? t('scan.lookupHint') : t('scan.hint')}</Text>
      </View>
      <Pressable onPress={() => navigation.goBack()} style={[styles.close, { top: insets.top + 12 }]}>
        <X color="#fff" size={24} />
      </Pressable>

      {toast ? (
        <Animated.View
          entering={FadeInDown.duration(160)}
          exiting={FadeOutUp.duration(160)}
          style={[styles.toast, { top: insets.top + 16 }]}>
          <Check color="#fff" size={16} />
          <Text style={styles.toastTxt}>{toast}</Text>
        </Animated.View>
      ) : null}

      {mode === 'sell' ? (
        <View style={[styles.bill, { paddingBottom: insets.bottom + 14 }]}>
          <View style={[styles.billIcon, { backgroundColor: colors.primary }]}><ShoppingCart color="#fff" size={22} /></View>
          <View style={styles.flex}>
            <Text style={styles.billK}>{count} {t('sell.items')}</Text>
            <Text style={styles.billV}>{money(total)}</Text>
          </View>
          <Pressable onPress={() => setBillOpen(true)} style={styles.billBtn}>
            <Text style={[styles.billBtnTxt, { color: colors.primary }]}>{t('scan.viewBill')}</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Scanned item card: camera is paused until the user picks an action */}
      {pending ? (
        <Animated.View entering={FadeInDown.duration(200)} style={[styles.sheet, { paddingBottom: insets.bottom + 16, backgroundColor: colors.surface }]}>
          {p ? (
            <>
              <Text style={[styles.pName, { color: colors.text }]} numberOfLines={2}>{p.name}</Text>
              <Text style={[styles.pSub, { color: colors.textMuted }]}>
                {money(p.sale_price)} · {p.stock} {unitOf(p.unit)} · {inCart(p.id)} {t('scan.inBill')}
              </Text>
              {room > 0 ? (
                <>
                  <View style={styles.stepRow}>
                    <Pressable style={[styles.stepBtn, { backgroundColor: colors.surfaceAlt }]} onPress={() => setQty(q => Math.max(1, q - 1))}>
                      <Minus color="#2563EB" size={22} />
                    </Pressable>
                    <Text style={[styles.stepQty, { color: colors.text }]}>{qty}</Text>
                    <Pressable style={[styles.stepBtn, { backgroundColor: colors.surfaceAlt }]} onPress={() => setQty(q => Math.min(room, q + 1))}>
                      <Plus color="#2563EB" size={22} />
                    </Pressable>
                  </View>
                  <Button title={`${t('scan.addToBill')}  •  ${money(p.sale_price * qty)}`} onPress={confirmAdd} />
                </>
              ) : (
                <View style={styles.gap}>
                  <Text style={[styles.warn, { color: colors.danger }]}>{p.stock <= 0 ? t('stock.outOf') : t('stock.onlyLeft', { n: p.stock })}</Text>
                  <Button title={t('stock.addMore')} onPress={() => setStockFor(p)} />
                </View>
              )}
            </>
          ) : (
            <>
              <Text style={[styles.pName, { color: colors.text }]}>{t('scan.notFound')}: {pending.code}</Text>
              {mode === 'lookup' ? (
                <Pressable
                  onPress={() => {
                    setScan(pending.code); // ProductForm picks this up as the barcode
                    navigation.replace('ProductForm');
                  }}
                  style={[styles.newBtn, { backgroundColor: colors.primary }]}>
                  <PackagePlus color={colors.onPrimary} size={18} />
                  <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>{t('scan.addAsNew')}</Text>
                </Pressable>
              ) : null}
            </>
          )}
          <Pressable onPress={resume} style={styles.next}>
            <ScanLine color="#2563EB" size={18} />
            <Text style={[styles.nextTxt, { color: colors.primary }]}>{t('scan.scanNext')}</Text>
          </Pressable>
        </Animated.View>
      ) : null}

      {/* Bill sheet: review / edit the bill without leaving the scanner */}
      {billOpen ? (
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setBillOpen(false)} />
          <Animated.View entering={FadeInDown.duration(220)} style={[styles.sheet, styles.billSheet, { paddingBottom: insets.bottom + 16, backgroundColor: colors.surface }]}>
            <View style={styles.sheetHead}>
              <Text style={[styles.pName, { color: colors.text }]}>{t('scan.yourBill')}</Text>
              <Pressable onPress={() => setBillOpen(false)} hitSlop={10}><X color={colors.text} size={22} /></Pressable>
            </View>
            <ScrollView style={styles.list}>
              {items.length === 0 ? <Text style={[styles.pSub, { color: colors.textMuted }]}>{t('scan.emptyBill')}</Text> : null}
              {items.map(i => (
                <View key={i.product.id} style={[styles.line, { borderColor: colors.border }]}>
                  <View style={styles.flex}>
                    <Text style={[styles.lineName, { color: colors.text }]} numberOfLines={1}>{i.product.name}</Text>
                    <Text style={[styles.pSub, { color: colors.textMuted }]}>{money(i.product.sale_price)} × {i.qty} = {money(i.product.sale_price * i.qty)}</Text>
                  </View>
                  <Pressable style={[styles.miniBtn, { backgroundColor: colors.surfaceAlt }]} onPress={() => (i.qty <= 1 ? remove(i.product.id) : setQtyOf(i.product.id, i.qty - 1))}>
                    {i.qty <= 1 ? <Trash2 color={colors.danger} size={16} /> : <Minus color="#2563EB" size={16} />}
                  </Pressable>
                  <Text style={[styles.miniQty, { color: colors.text }]}>{i.qty}</Text>
                  <Pressable style={[styles.miniBtn, { backgroundColor: colors.surfaceAlt }]} onPress={() => setQtyOf(i.product.id, i.qty + 1)}>
                    <Plus color="#2563EB" size={16} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
            <View style={styles.totalRow}>
              <Text style={[styles.lineName, { color: colors.text }]}>{t('scan.total')}</Text>
              <Text style={[styles.billTotal, { color: colors.primary }]}>{money(total)}</Text>
            </View>
            <View style={styles.gap}>
              <Button
                title={t('scan.checkout')}
                disabled={items.length === 0}
                onPress={() => {
                  setBillOpen(false);
                  navigation.navigate('Checkout');
                }}
              />
              <Pressable onPress={() => { setBillOpen(false); resume(); }} style={styles.next}>
                <ScanLine color="#2563EB" size={18} />
                <Text style={[styles.nextTxt, { color: colors.primary }]}>{t('scan.scanNext')}</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      ) : null}

      <QuickStockModal
        product={stockFor}
        reason={stockFor ? t('stock.outOf') : undefined}
        actionLabel={t('stock.addAndSell')}
        onClose={() => setStockFor(null)}
        onDone={np => {
          setStockFor(null);
          setPending({ code: pending?.code ?? '', product: np });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  black: { backgroundColor: '#000' },
  white: { color: '#fff' },
  mt: { marginTop: 20 },
  btnW: { width: 220 },
  centerTxt: { color: '#fff', textAlign: 'center', marginBottom: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  frameWrap: { alignItems: 'center', justifyContent: 'center' },
  frame: { width: 280, height: 170, borderRadius: 20, borderWidth: 3, borderColor: '#fff' },
  hint: { color: '#fff', marginTop: 16, fontWeight: '600' },
  close: { position: 'absolute', right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, maxWidth: '85%', backgroundColor: '#10B981' },
  toastTxt: { color: '#fff', fontWeight: '700' },
  gap: { gap: 10 },
  overlay: { ...(StyleSheet.absoluteFill as object), backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 12 },
  billSheet: { maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pName: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  pSub: { color: '#64748B', fontWeight: '600' },
  warn: { color: '#EF4444', fontWeight: '800', fontSize: 16 },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFE9E0', alignItems: 'center', justifyContent: 'center' },
  stepQty: { fontSize: 30, fontWeight: '800', color: '#0F172A', minWidth: 48, textAlign: 'center' },
  newBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 25 },
  next: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44 },
  nextTxt: { color: '#2563EB', fontWeight: '800', fontSize: 15 },
  list: { flexGrow: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#E2E8F0' },
  lineName: { fontWeight: '700', color: '#0F172A', fontSize: 15 },
  miniBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  miniQty: { minWidth: 24, textAlign: 'center', fontWeight: '800', color: '#0F172A' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billTotal: { fontSize: 22, fontWeight: '800', color: '#2563EB' },
  bill: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14, paddingHorizontal: 16, backgroundColor: 'rgba(11,18,32,0.92)', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  billIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  billK: { color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
  billV: { color: '#fff', fontSize: 20, fontWeight: '800' },
  billBtn: { backgroundColor: '#fff', paddingHorizontal: 18, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  billBtnTxt: { color: '#2563EB', fontWeight: '800' },
});
