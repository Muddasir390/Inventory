import React from 'react';
import { KeyboardAvoidingView, StyleProp, ViewStyle } from 'react-native';

/** Root wrapper for any screen with inputs: lifts content above the keyboard on Android and iOS. */
export const KeyboardScreen = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) => (
  <KeyboardAvoidingView style={[{ flex: 1 }, style]} behavior="padding">
    {children}
  </KeyboardAvoidingView>
);
