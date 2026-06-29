import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Animated, SafeAreaView, ActivityIndicator,
  Vibration, KeyboardAvoidingView, Platform,
} from 'react-native';
import { login } from '../api/client';

interface LoginScreenProps {
  onLoginSuccess?: () => void;
}

const MAX_ATTEMPTS = 3;
const LOCKOUT_SECONDS = 30;

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedOut, setLockedOut] = useState(false);
  const [lockCountdown, setLockCountdown] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    // Auto-focus keyboard on mount
    setTimeout(() => inputRef.current?.focus(), 300);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const triggerShake = () => {
    Vibration.vibrate(60);
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const startLockout = () => {
    setLockedOut(true);
    setLockCountdown(LOCKOUT_SECONDS);
    timerRef.current = setInterval(() => {
      setLockCountdown(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setLockedOut(false);
          setAttempts(0);
          setErrorMsg(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const submitPasscode = async (code: string) => {
    if (!code.trim() || loading || lockedOut || success) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const isSuccess = await login({ passcode: code.trim() });
      if (isSuccess) {
        setSuccess(true);
        setTimeout(() => onLoginSuccess?.(), 400);
      } else {
        const next = attempts + 1;
        setAttempts(next);
        setPasscode('');
        triggerShake();
        if (next >= MAX_ATTEMPTS) {
          setErrorMsg('Too many attempts. Contact supervisor.');
          startLockout();
        } else {
          setErrorMsg(`Incorrect passcode. ${MAX_ATTEMPTS - next} attempt(s) remaining.`);
        }
      }
    } catch (e: any) {
      setPasscode('');
      triggerShake();
      setErrorMsg(e?.message || 'Authentication error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.kav}
      >
        <View style={s.content}>

          {/* Icon */}
          <View style={[s.iconCircle, success && s.iconCircleSuccess]}>
            <Text style={s.iconText}>{success ? '✓' : '🏥'}</Text>
          </View>

          {/* Title */}
          <Text style={s.title}>Rural Health AI</Text>
          <Text style={s.subtitle}>CHW Surveillance Portal</Text>
          <View style={s.divider} />

          {/* Input */}
          <Animated.View style={[s.inputWrap, { transform: [{ translateX: shakeAnim }] }]}>
            <TextInput
              ref={inputRef}
              style={[
                s.input,
                errorMsg ? s.inputError : null,
                success ? s.inputSuccess : null,
              ]}
              value={passcode}
              onChangeText={text => {
                if (!lockedOut && !loading && !success) {
                  setErrorMsg(null);
                  setPasscode(text);
                }
              }}
              onSubmitEditing={() => submitPasscode(passcode)}
              placeholder="Enter passcode"
              placeholderTextColor="rgba(168,213,181,0.4)"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="default"
              returnKeyType="go"
              returnKeyLabel="Login"
              editable={!lockedOut && !loading && !success}
              blurOnSubmit={false}
            />
          </Animated.View>

          {/* Error / Success message */}
          <View style={s.messageBox}>
            {errorMsg ? (
              <Text style={[s.msgText, s.msgError]}>
                {errorMsg}{lockedOut && lockCountdown > 0 ? ` (${lockCountdown}s)` : ''}
              </Text>
            ) : success ? (
              <Text style={[s.msgText, s.msgSuccess]}>✓ Access granted — loading…</Text>
            ) : null}
          </View>

          {/* Login button */}
          <TouchableOpacity
            style={[
              s.loginBtn,
              (!passcode.trim() || lockedOut || success) && s.loginBtnDisabled,
            ]}
            onPress={() => submitPasscode(passcode)}
            disabled={!passcode.trim() || lockedOut || loading || success}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#0B2A1A" />
            ) : (
              <Text style={s.loginBtnText}>
                {success ? '✓ Access Granted' : lockedOut ? `Locked (${lockCountdown}s)` : 'Authenticate →'}
              </Text>
            )}
          </TouchableOpacity>

          <Text style={s.footer}>🔒 Credentials verified against local backend</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B2A1A' },
  kav: { flex: 1 },
  content: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 28, paddingBottom: 32,
  },
  iconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 2, borderColor: 'rgba(46,204,113,0.2)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 18,
    shadowColor: '#2ECC71', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 12,
  },
  iconCircleSuccess: {
    backgroundColor: 'rgba(46,204,113,0.18)',
    borderColor: '#2ECC71',
  },
  iconText: { fontSize: 30 },
  title: {
    fontSize: 26, fontWeight: '800', color: '#fff', letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 12, color: '#A8D5B5', letterSpacing: 1.5,
    textTransform: 'uppercase', marginTop: 6,
  },
  divider: {
    width: 36, height: 2, backgroundColor: '#2ECC71',
    marginTop: 18, marginBottom: 36, borderRadius: 2,
  },
  inputWrap: { width: '100%', marginBottom: 14 },
  input: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1.5, borderColor: 'rgba(46,204,113,0.25)',
    borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 16,
    color: '#fff', fontSize: 18,
    letterSpacing: 6,
  },
  inputError: {
    borderColor: 'rgba(231,76,60,0.6)',
    backgroundColor: 'rgba(231,76,60,0.04)',
  },
  inputSuccess: {
    borderColor: 'rgba(46,204,113,0.6)',
    backgroundColor: 'rgba(46,204,113,0.06)',
  },
  messageBox: { minHeight: 44, justifyContent: 'center', marginBottom: 18, width: '100%' },
  msgText: {
    fontSize: 13, textAlign: 'center', fontWeight: '600',
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 8, borderWidth: 1, overflow: 'hidden',
  },
  msgError: {
    color: '#E74C3C',
    backgroundColor: 'rgba(231,76,60,0.12)',
    borderColor: 'rgba(231,76,60,0.3)',
  },
  msgSuccess: {
    color: '#2ECC71',
    backgroundColor: 'rgba(46,204,113,0.12)',
    borderColor: 'rgba(46,204,113,0.3)',
  },
  loginBtn: {
    width: '100%', paddingVertical: 16,
    backgroundColor: '#2ECC71', borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#2ECC71', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35, shadowRadius: 14,
    elevation: 6,
  },
  loginBtnDisabled: {
    backgroundColor: 'rgba(46,204,113,0.12)',
    shadowOpacity: 0,
    elevation: 0,
  },
  loginBtnText: {
    color: '#07150C', fontWeight: '800', fontSize: 15, letterSpacing: 1.5, textTransform: 'uppercase',
  },
  footer: {
    position: 'absolute', bottom: 24,
    color: 'rgba(168,213,181,0.4)', fontSize: 11,
  },
});

export default LoginScreen;
