import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Platform, Text, TextInput, ScrollView, KeyboardAvoidingView, TouchableOpacity, useWindowDimensions, PanResponder, Animated, Keyboard, StatusBar, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { api } from '../utils/api';

export default function ChatbotScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomInset = insets?.bottom || 0;
  const isSmallPhone = width <= 380;
  const dragX = useRef(new Animated.Value(0)).current;
  const [draggingIndex, setDraggingIndex] = useState(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [role, setRole] = useState('friend');
  const [query, setQuery] = useState('');
  const [chatLog, setChatLog] = useState([]); // {sender: 'user'|'ai', message: string}
  const [showTutorSettings, setShowTutorSettings] = useState(false);
  const [pendingReply, setPendingReply] = useState(null);
  const [inputExpanded, setInputExpanded] = useState(false);
  const keyboardOffset = Platform.select({
    ios: 44 + bottomInset, // typical iOS nav height + bottom safe area
    android: (StatusBar.currentHeight || 0) + 56 + bottomInset, // status bar + toolbar + bottom inset
  });

  // Tutor fields
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [interests, setInterests] = useState('');
  const [timePeriod, setTimePeriod] = useState('');

  const scrollRef = useRef(null);

  useEffect(() => {
    if (role === 'tutor') setShowTutorSettings(true); else setShowTutorSettings(false);
  }, [role]);

  // Track keyboard height so we can pad the ScrollView bottom and keep content visible
  useEffect(() => {
    const showSub = Keyboard.addListener(Platform.select({ ios: 'keyboardWillShow', android: 'keyboardDidShow' }), (e) => {
      const h = e?.endCoordinates?.height || 0;
      setKeyboardHeight(h);
      // Ensure we scroll to end after keyboard shows
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    });
    const hideSub = Keyboard.addListener(Platform.select({ ios: 'keyboardWillHide', android: 'keyboardDidHide' }), () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub?.remove?.();
      hideSub?.remove?.();
    };
  }, []);

  const extractJSON = (message) => {
    if (!message) return '';
    let cleaned = String(message).trim();
    // Strip triple backticks and optional language tag
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```[a-zA-Z]*\s*/, '').replace(/```\s*$/, '').trim();
    }
    // If the content contains an array JSON anywhere, extract the outermost []
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket !== -1 && firstBracket < lastBracket) {
      return cleaned.substring(firstBracket, lastBracket + 1);
    }
    // Else try to extract an object {}
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
      return cleaned.substring(firstBrace, lastBrace + 1);
    }
    return cleaned;
  };

  const renderAIMessage = (message) => {
    try {
      const cleaned = extractJSON(message);
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) {
        return (
          <View>
            {parsed.map((card, i) => (
              <View key={i} style={styles.aiCard}>
                {card?.title ? <Text style={styles.aiCardTitle}>{String(card.title)}</Text> : null}
                {Array.isArray(card?.keyPoints) ? (
                  <View style={{ marginTop: 6 }}>
                    {card.keyPoints.map((kp, k) => (
                      <Text key={k} style={styles.aiCardList}>• {String(kp)}</Text>
                    ))}
                  </View>
                ) : null}
                {card?.example ? (
                  <View style={styles.aiCardExampleWrap}>
                    <Text style={styles.aiCardExample}>{String(card.example)}</Text>
                  </View>
                ) : null}
                {card?.feedback ? (
                  <Text style={styles.aiCardFeedback}>{String(card.feedback)}</Text>
                ) : null}
              </View>
            ))}
          </View>
        );
      }
      if (parsed && typeof parsed === 'object') {
        const card = parsed;
        return (
          <View style={styles.aiCard}>
            {card?.title ? <Text style={styles.aiCardTitle}>{String(card.title)}</Text> : null}
            {Array.isArray(card?.keyPoints) ? (
              <View style={{ marginTop: 6 }}>
                {card.keyPoints.map((kp, k) => (
                  <Text key={k} style={styles.aiCardList}>• {String(kp)}</Text>
                ))}
              </View>
            ) : null}
            {card?.example ? (
              <View style={styles.aiCardExampleWrap}>
                <Text style={styles.aiCardExample}>{String(card.example)}</Text>
              </View>
            ) : null}
            {card?.feedback ? (
              <Text style={styles.aiCardFeedback}>{String(card.feedback)}</Text>
            ) : null}
          </View>
        );
      }
    } catch (e) {
      // fall through
    }
    return <View style={[styles.bubble, styles.aiBubble]}><Text style={styles.aiText}>{message}</Text></View>;
  };

  const handleSend = async () => {
    if (!query.trim()) return;
    let fullQuery = query;
    if (role === 'tutor') {
      const extra = [];
      if (name) extra.push('Name: ' + name);
      if (subject) extra.push('Subject: ' + subject);
      if (grade) extra.push('Grade: ' + grade);
      if (interests) {
        const interestList = interests.split(',').map(i => i.trim()).filter(Boolean);
        extra.push('Interests: ' + interestList.join(', '));
      }
      if (timePeriod) extra.push('Time Period: ' + timePeriod);
      fullQuery += extra.length > 0 ? ' | Info: ' + extra.join(', ') : '';
    }
    // Preserve the message being replied to (if any) for tagging
    const currentReply = pendingReply;
    if (currentReply) {
      fullQuery = 'Replying to: "' + currentReply + '" | ' + query;
      setPendingReply(null);
    }

    setChatLog(prev => [...prev, { sender: 'user', message: query, repliedTo: currentReply || undefined }]);
    setQuery('');
    setShowTutorSettings(false);
    setChatLog(prev => [...prev, { sender: 'ai', message: 'Typing...' }]);
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

    try {
      const res = await api.post('/ai', { query: fullQuery, role }, { timeout: 45000 });
      setChatLog(prev => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.sender === 'ai' && last.message === 'Typing...') {
          updated[updated.length - 1] = { sender: 'ai', message: res?.data?.ans ?? 'No response', repliedTo: currentReply || undefined };
        } else {
          updated.push({ sender: 'ai', message: res?.data?.ans ?? 'No response', repliedTo: currentReply || undefined });
        }
        return updated;
      });
    } catch (err) {
      setChatLog(prev => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.sender === 'ai' && last.message === 'Typing...') {
          updated[updated.length - 1] = { sender: 'ai', message: 'Error contacting AI.' };
        } else {
          updated.push({ sender: 'ai', message: 'Error contacting AI.' });
        }
        return updated;
      });
    } finally {
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: 'padding', android: 'height' })}
      keyboardVerticalOffset={keyboardOffset}
    >
      {/* <View style={styles.header}><Text style={styles.headerTitle}>AI Chatbot</Text></View> */}

      {/* Role selector */}
      <View style={styles.roleRow}>
        {['friend','tutor','mentor'].map(r => (
          <TouchableOpacity key={r} style={[styles.rolePill, role === r && styles.rolePillActive]} onPress={() => setRole(r)}>
            <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{r.charAt(0).toUpperCase() + r.slice(1)}</Text>
          </TouchableOpacity>
        ))}
        {role === 'tutor' && (
          <TouchableOpacity onPress={() => setShowTutorSettings(s => !s)} style={styles.infoBtn}>
            <Text style={styles.infoBtnText}>{showTutorSettings ? 'Hide Info' : 'Show Info'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tutor settings */}
      {showTutorSettings && role === 'tutor' && (
        <View style={styles.tutorBox}>
          <TextInput placeholder="Name" value={name} onChangeText={setName} style={styles.input} />
          <TextInput placeholder="Subject" value={subject} onChangeText={setSubject} style={styles.input} />
          <TextInput placeholder="Grade" value={grade} onChangeText={setGrade} style={styles.input} />
          <TextInput placeholder="Interests (comma-separated)" value={interests} onChangeText={setInterests} style={styles.input} />
          <TextInput placeholder="Time Period (optional)" value={timePeriod} onChangeText={setTimePeriod} style={styles.input} />
        </View>
      )}

      {/* Chat window */}
      <ScrollView
        style={styles.chatWindow}
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: (keyboardHeight > 0 ? keyboardHeight + bottomInset : 0) }}
        ref={scrollRef}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode={Platform.select({ ios: 'interactive', android: 'on-drag' })}
        contentInsetAdjustmentBehavior="never"
        contentInset={{ bottom: keyboardHeight > 0 ? keyboardHeight + bottomInset : 0 }}
        scrollIndicatorInsets={{ bottom: keyboardHeight > 0 ? keyboardHeight + bottomInset : 0 }}
      >
        {chatLog.map((entry, idx) => {
          const isUser = entry.sender === 'user';
          // Create a swipe responder per row to trigger reply on horizontal swipe
          const responder = PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dy) < 20,
            onPanResponderGrant: () => {
              setDraggingIndex(idx);
            },
            onPanResponderMove: (_, g) => {
              if (draggingIndex === idx) {
                const clamped = Math.max(-96, Math.min(96, g.dx));
                dragX.setValue(clamped);
              }
            },
            onPanResponderRelease: (_, g) => {
              const shouldReply = Math.abs(g.dx) > 36;
              Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start(() => {
                setDraggingIndex(null);
              });
              if (shouldReply) {
                setPendingReply(entry.message);
              }
            },
            onPanResponderTerminate: () => {
              Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start(() => {
                setDraggingIndex(null);
              });
            }
          });
          return (
            <View key={idx} style={[styles.row, { justifyContent: isUser ? 'flex-end' : 'flex-start' }]}>
              <Animated.View
                {...responder.panHandlers}
                style={{ transform: [{ translateX: draggingIndex === idx ? dragX : 0 }] }}
              >
              {isUser ? (
                <View style={[
                  styles.bubble,
                  styles.userBubble,
                  isSmallPhone && { maxWidth: Math.round(0.88 * width) },
                ]}>
                  {entry?.repliedTo ? (
                    <View style={styles.replyTagBox}>
                      <Text numberOfLines={1} style={styles.replyTagText}>{String(entry.repliedTo)}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.userText}>{entry.message}</Text>
                </View>
              ) : (
                <View style={isSmallPhone ? { maxWidth: Math.round(0.92 * width) } : null}>
                  {entry?.repliedTo ? (
                    <View style={styles.replyTagBoxAI}>
                      <Text numberOfLines={1} style={styles.replyTagTextAI}>{String(entry.repliedTo)}</Text>
                    </View>
                  ) : null}
                  {renderAIMessage(entry.message)}
                </View>
              )}
              </Animated.View>
            </View>
          );
        })}
        {/* bottom spacer only when keyboard is shown */}
        <View style={{ height: keyboardHeight > 0 ? keyboardHeight + bottomInset : 0 }} />
      </ScrollView>

      {/* Replying to */}
      {pendingReply ? (
        <View style={styles.pendingReply}>
          <Text style={styles.pendingReplyTop}>Replying to:</Text>
          <Text numberOfLines={2} style={styles.pendingReplyText}>{pendingReply}</Text>
          <TouchableOpacity onPress={() => setPendingReply(null)} style={styles.cancelReply}><Text style={styles.cancelReplyText}>✕</Text></TouchableOpacity>
        </View>
      ) : null}

      {/* Input */}
      <View style={[
        styles.inputRow,
        { paddingVertical: 8, paddingBottom: 8 + (keyboardHeight > 0 ? 0 : bottomInset) }
      ]}>
        <TextInput
          placeholder="Type a message..."
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSend}
          onFocus={() => {
            setInputExpanded(true);
            setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
          }}
          multiline={false}
          numberOfLines={1}
          blurOnSubmit
          allowFontScaling={false}
          style={[
            styles.textField,
            Platform.OS === 'android' && { textAlignVertical: 'center' }
          ]}
          returnKeyType="send"
        />
        <TouchableOpacity onPress={handleSend} style={styles.sendBtn} accessibilityRole="button" accessibilityLabel="Send message">
          <Icon name="send" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
      {/* Full-screen input composer */}
      <Modal
        visible={inputExpanded}
        animationType="slide"
        onRequestClose={() => setInputExpanded(false)}
        presentationStyle={Platform.select({ ios: 'fullScreen', android: 'fullScreen' })}
      >
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.select({ ios: 'padding', android: 'height' })}
          keyboardVerticalOffset={keyboardOffset}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setInputExpanded(false)} style={styles.modalCloseBtn} accessibilityRole="button" accessibilityLabel="Close composer">
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <TextInput
              style={styles.modalTextField}
              multiline
              autoFocus
              placeholder="Type a message..."
              value={query}
              onChangeText={setQuery}
              textAlignVertical="top"
              returnKeyType="default"
            />
            <TouchableOpacity
              onPress={() => { handleSend(); setInputExpanded(false); }}
              style={styles.modalSendBtn}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Text style={styles.modalSendText}>Send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  header: { paddingTop: 14, paddingBottom: 8, alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },

  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  rolePill: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#E5E7EB' },
  rolePillActive: { backgroundColor: '#4F46E5' },
  roleText: { color: '#111827', fontWeight: '600' },
  roleTextActive: { color: '#fff' },
  infoBtn: { marginLeft: 'auto', paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#0EA5E9', borderRadius: 8 },
  infoBtnText: { color: '#fff', fontWeight: '700' },

  tutorBox: { backgroundColor: '#fff', padding: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#E5E7EB' },
  input: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8 },

  chatWindow: { flex: 1, backgroundColor: '#F5F5F5' },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  userBubble: { backgroundColor: '#4F46E5', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#E5E7EB', borderBottomLeftRadius: 4 },
  userText: { color: '#fff' },
  aiText: { color: '#111827' },
  replyBtn: { marginLeft: 6, paddingHorizontal: 6, paddingVertical: 4 },
  replyText: { color: '#0EA5E9', fontSize: 12, fontWeight: '600' },

  // Tag shown inside the user's outgoing bubble when replying to a message
  replyTagBox: { marginBottom: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#6366F1', alignSelf: 'flex-start', borderRadius: 6, maxWidth: '100%' },
  replyTagText: { color: '#fff', fontSize: 12, opacity: 0.9 },

  pendingReply: { marginHorizontal: 12, marginBottom: 6, backgroundColor: '#EEE', borderLeftWidth: 4, borderLeftColor: '#4F46E5', borderRadius: 12, padding: 10 },
  pendingReplyTop: { fontSize: 11, color: '#6B7280' },
  pendingReplyText: { marginTop: 4, color: '#111827' },
  cancelReply: { position: 'absolute', right: 6, top: 6, padding: 6 },
  cancelReplyText: { color: '#6B7280', fontWeight: '700' },

  inputRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  textField: { flex: 1, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, height: 44, fontSize: 16 },
  sendBtn: { backgroundColor: '#4F46E5', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontWeight: '700' },

  aiCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 12, marginBottom: 8, maxWidth: '90%' },
  aiCardTitle: { fontSize: 16, fontWeight: '700', color: '#2563EB' },
  aiCardList: { marginTop: 4, color: '#111827' },
  aiCardExampleWrap: { backgroundColor: '#F3F4F6', padding: 8, borderRadius: 8, marginTop: 6 },
  aiCardExample: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }), fontSize: 12, color: '#111827' },
  aiCardFeedback: { marginTop: 6, alignSelf: 'flex-start', backgroundColor: '#E0F2FE', color: '#0369A1', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' }
  ,
  // Full-screen composer styles
  modalContainer: { flex: 1, backgroundColor: '#F0F2F5' },
  modalHeader: { paddingTop: 14, paddingBottom: 8, paddingHorizontal: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', alignItems: 'flex-end' },
  modalCloseBtn: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#E5E7EB', borderRadius: 8 },
  modalCloseText: { color: '#111827', fontWeight: '700' },
  modalBody: { flex: 1, padding: 12, gap: 12 },
  modalTextField: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 12, fontSize: 16 },
  modalSendBtn: { backgroundColor: '#4F46E5', paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modalSendText: { color: '#fff', fontWeight: '700', fontSize: 16 }
});
