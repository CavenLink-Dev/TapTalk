/**
 * components/ErrorBoundary.tsx — root-level crash catcher.
 *
 * React Native's red-box only appears in dev. In production a thrown error
 * inside a render path collapses the screen to blank. This boundary catches
 * those and shows a calm "Something went wrong" surface with a retry button,
 * so AAC users never lose access to Emergency / settings because of one bad
 * render.
 *
 * Wrap once at the very root (`app/_layout.tsx`).
 */

import { sentryCapture } from '@/lib/sentry';
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Spacing, FontSize, Fonts, Radius, MaxFontScale } from '@/constants/theme';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.warn('[ErrorBoundary]', error.message, info.componentStack);
    sentryCapture(error, { componentStack: info.componentStack ?? '' });
  }

  reset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.root} accessibilityRole="alert">
        <Text style={styles.title} maxFontSizeMultiplier={MaxFontScale.display}>
          Something went wrong
        </Text>
        <Text style={styles.body} maxFontSizeMultiplier={MaxFontScale.body}>
          VocaLink hit an unexpected error. Tap below to retry. Your data is safe.
        </Text>
        {this.state.error?.message ? (
          <Text style={styles.detail} maxFontSizeMultiplier={MaxFontScale.compact}>
            {this.state.error.message}
          </Text>
        ) : null}
        <TouchableOpacity
          onPress={this.reset}
          style={styles.btn}
          accessibilityRole="button"
          accessibilityLabel="Try again"
        >
          <Text style={styles.btnText} maxFontSizeMultiplier={MaxFontScale.body}>
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: '#000',
  },
  title: {
    color: '#fff',
    fontSize: FontSize.xxl,
    fontFamily: Fonts.bold,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  body: {
    color: '#fff',
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    opacity: 0.9,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  detail: {
    color: '#fff',
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  btn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    minHeight: 44,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },
});
