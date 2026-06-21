import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TextInput, Pressable, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import Constants from 'expo-constants';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useBookingRoom, useAuthStore, type ChatMessage } from '@zerodrop/shared';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Chat'>;

const SOCKET_URL = (Constants.expoConfig?.extra?.socketUrl as string) ?? 'http://localhost:4000';

export default function ChatScreen({ route }: Props) {
  const { bookingId } = route.params;
  const currentUserId = useAuthStore((s) => s.user?.id);
  const socket = useBookingRoom(SOCKET_URL, bookingId);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    const onMessage = (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    };
    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:message', onMessage);
    };
  }, [socket]);

  const send = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    socket.emit('chat:message', { bookingId, message: trimmed });
    setDraft('');
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.senderId === currentUserId ? styles.bubbleMine : styles.bubbleTheirs]}>
            <Text style={item.senderId === currentUserId ? styles.bubbleTextMine : styles.bubbleTextTheirs}>
              {item.message}
            </Text>
          </View>
        )}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Type a message..."
          onSubmitEditing={send}
        />
        <Pressable style={styles.sendButton} onPress={send}>
          <Text style={styles.sendButtonText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  list: { padding: 16 },
  bubble: { maxWidth: '75%', padding: 12, borderRadius: 14, marginBottom: 8 },
  bubbleMine: { backgroundColor: '#0B5E59', alignSelf: 'flex-end' },
  bubbleTheirs: { backgroundColor: '#f0f0f0', alignSelf: 'flex-start' },
  bubbleTextMine: { color: '#fff' },
  bubbleTextTheirs: { color: '#222' },
  inputRow: { flexDirection: 'row', padding: 12, borderTopWidth: 1, borderTopColor: '#eee', gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  sendButton: { backgroundColor: '#0B5E59', borderRadius: 20, paddingHorizontal: 18, justifyContent: 'center' },
  sendButtonText: { color: '#fff', fontWeight: '700' },
});
