/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, {useRef} from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';


// Mapeamento de acordes para as frequências de suas notas.
// Ex: C Maior (C4, E4, G4). Você precisará adicionar todos os acordes aqui.
const chordFrequencies: {[key: string]: number[]} = {
  // Tônicas
  C: [261.63, 329.63, 392.0],
  C7: [261.63, 329.63, 392.0, 466.16], // C-E-G-Bb
  C6: [261.63, 329.63, 392.0, 440.0], // C-E-G-A
  Cm7: [261.63, 311.13, 392.0, 466.16], // C-Eb-G-Bb
  'C△7': [261.63, 329.63, 392.0, 493.88], // C-E-G-B (Cmaj7)

  // Subdominantes
  F: [349.23, 440.0, 523.25],
  F7: [349.23, 440.0, 523.25, 622.25], // F-A-C-Eb
  'F△7': [349.23, 440.0, 523.25, 659.25], // F-A-C-E (Fmaj7)
  Fm7: [349.23, 415.3, 523.25, 622.25], // F-Ab-C-Eb

  // Dominantes
  G: [392.0, 493.88, 587.33],
  G7: [392.0, 493.88, 587.33, 698.46], // G-B-D-F

  // Relativas
  Am7: [440.0, 523.25, 659.25, 783.99], // A-C-E-G
  Dm7: [293.66, 349.23, 440.0, 523.25], // D-F-A-C
  Em7: [329.63, 392.0, 493.88, 587.33], // E-G-B-D
  A7: [440.0, 554.37, 659.25, 783.99], // A-C#-E-G
  Eb7: [311.13, 369.99, 466.16, 554.37], // Eb-G-Bb-Db
};

const ChordButton = ({
  chord,
  color,
  onPress,
}: {
  chord: string;
  color: string;
  onPress: (chord: string) => void;
}) => (
  <TouchableOpacity
    style={[styles.chordButton, {backgroundColor: color}]}
    onPress={() => onPress(chord)}>
    <Text style={styles.buttonText}>{chord}</Text>
  </TouchableOpacity>
);

const ChordRow = ({
  label,
  chords,
  color,
  onChordPress,
}: {
  label: string;
  chords: string[];
  color: string;
  onChordPress: (chord: string) => void;
}) => (
  <View style={styles.chordSection}>
    <Text style={styles.sectionTitle}>{label}</Text>
    <View style={styles.chordRow}>
      {chords.map(c => (
        <ChordButton key={c} chord={c} color={color} onPress={onChordPress} />
      ))}
    </View>
  </View>
);

function App() {
  const webViewRef = useRef<WebView>(null);
  const isDarkMode = useColorScheme() === 'dark';
  const backgroundStyle = {
    backgroundColor: isDarkMode ? '#4A4A4A' : '#F3F3F3',
    flex: 1,
  };

  // Este código HTML e JS será executado dentro da WebView para gerar o áudio.
  const audioHtml = `
  <html>
    <body>
      <script>
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();

        function playChord(frequencies, duration = 1.0) {
          frequencies.forEach(freq => {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            const now = audioContext.currentTime;

            oscillator.type = 'triangle'; // Onda mais rica que a 'sine'
            oscillator.frequency.setValueAtTime(freq, now);

            // Envelope ADSR para um som mais percussivo (ataque rápido, decaimento)
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(0.4, now + 0.05); // Ataque rápido
            gainNode.gain.exponentialRampToValueAtTime(
              0.0001,
              now + duration,
            );

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.start();
            oscillator.stop(now + duration);
          });
        }

        // CORRETO: receber mensagens do React Native
        document.addEventListener("message", function(event) {
          const data = JSON.parse(event.data);
          if (data.frequencies) {
            playChord(data.frequencies);
          }
        });

      </script>
    </body>
  </html>
`;

  const playSound = (chord: string) => {
    console.log('const playSound = (chord: string)');
    const frequencies = chordFrequencies[chord];
    if (!frequencies) {
      console.warn(`Frequências não definidas para o acorde: ${chord}`);
      return;
    }

    // Envia as frequências para a WebView para serem tocadas.
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({frequencies}));
    }
  };

  // Função para receber mensagens da WebView (para debugging)
  const onWebViewMessage = (event: any) => {
    const message = JSON.parse(event.nativeEvent.data);
    //if (message.type === 'log')
      {
      console.log('[WebView Log]:', ...[message.data].flat());
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={backgroundStyle}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={styles.topBar}>
          <Text style={styles.keyText}>[ C ]</Text> 
          <Text style={styles.topBarIcon}>[🔀@]</Text>
          <Text style={styles.topBarIcon}>[🎹]</Text>
          <Text style={styles.bpmText}>[BPM: 120 ▼]</Text>
        </View>
        <View style={styles.container}>
          <ChordRow
            label="TÔNICA (I)"
            chords={['C', 'C7', 'C6', 'Cm7', 'C△7']}
            color="green"
            onChordPress={playSound}
          />
          <ChordRow
            label="SUBDOMINANTE (IV)"
            chords={['F', 'F7', 'F△7', 'Fm7', 'Fsus4']}
            color="blue"
            onChordPress={playSound}
          />
          <ChordRow
            label="DOMINANTE (V)"
            chords={['G', 'G7', 'G9', 'G13', 'G7sus4']}
            color="red"
            onChordPress={playSound}
          />
          <ChordRow
            label="RELATIVAS/CROMÁTICAS"
            chords={['Dm7', 'Am7', 'Em7', 'A7', 'Eb7']}
            color="gold"
            onChordPress={playSound}
          />
        </View>
        {/* WebView invisível que funciona como nosso motor de áudio */}
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{html: audioHtml, baseUrl: ''}}
          onMessage={onWebViewMessage}
          allowFileAccess={true}
          mediaPlaybackRequiresUserAction={false}
          style={{height: 0, width: 0, position: 'absolute'}}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  keyText: {fontSize: 16, fontWeight: 'bold'},
  topBarIcon: {fontSize: 16},
  bpmText: {fontSize: 16},
  chordSection: {marginVertical: 15},
  sectionTitle: {fontSize: 18, fontWeight: 'bold', marginBottom: 10},
  chordRow: {flexDirection: 'row', justifyContent: 'space-around'},
  chordButton: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default App;
