/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Tonal from 'tonal';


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
    style={[styles.chordButton, { backgroundColor: color }]}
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

  // --- Estados para os controles da Top Bar ---
  const [key, setKey] = useState('C');
  const [mode, setMode] = useState('major'); // 'major' ou 'minor'
  const [isKeyPickerVisible, setKeyPickerVisible] = useState(false);
  const [isModePickerVisible, setModePickerVisible] = useState(false);

  const backgroundStyle = {
    backgroundColor: isDarkMode ? '#4A4A4A' : '#F3F3F3',
    flex: 1,
  };

  // Este código HTML e JS será executado dentro da WebView para gerar o áudio.
  const audioHtml = `
  <html>
    <head>
      <script src="https://cdn.jsdelivr.net/npm/tonal/browser/tonal.min.js"></script>
    </head>
    <body>
      <script>
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // --- Normalizador de nomes de acordes ---
        function normalizeChordName(raw) {
window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', data: 'function normalizeChordName(raw): '}));
          if (!raw || typeof raw !== 'string') return raw;

          let s = raw.trim();

          // Normalizações comuns
          //  △ / Δ  => maj  (C△7 -> Cmaj7)
          //  M      => maj  (CM7 -> Cmaj7)
          //  °      => dim
          //  ø      => m7b5 (meio-diminuto)
          //  △7/Δ7  => maj7
          //  △9 etc => maj9 -> transformará △9 -> maj9

          // 1) remover espaços entre nota e símbolo ex: "C △7" -> "C△7"
          s = s.replace(/\s+/g, '');

          // 2) substituir símbolos Unicode por palavras Tonal-friendly
          // Prioridade: tratar os casos com 7,9,11,13 após o símbolo
          // Ex: C△7 -> Cmaj7
window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', data: 's: ' + s }));
          //s = s.replace(/△(?=\d)|Δ(?=\d)/g, 'maj');   // △7 -> maj7
          s = s.replace(/△/g, 'maj');   // △7 -> maj7
window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', data: 's: ' + s }));
          //s = s.replace(/△$|Δ$/g, 'maj');             // C△ -> Cmaj
          //s = s.replace(/M(?=\d)|M$/g, 'maj');        // CM7 -> Cmaj7 or CM -> Cmaj
/*
          // Se o usuário usou apenas '△' sem número, transformar para 'maj'
          s = s.replace(/△/g, 'maj').replace(/Δ/g, 'maj');

          // grau diminuto e meio-diminuto
          s = s.replace(/°/g, 'dim');
          // 'ø' meio-diminuto -> usar m7b5 que o Tonal entende
          s = s.replace(/ø/g, 'm7b5');

          // Alguns usuários escrevem "maj7" como "maj7" ok — mantemos
          // Normaliza sinais +/− (ex: C+ -> Caug)
          s = s.replace(/\+$/,'aug');
          s = s.replace(/♯/g, '#').replace(/♭/g, 'b');
*/
          // Garantir que coisas como Cmaj se tornem 'Cmaj' (Tonal aceita 'maj' e 'maj7')
          return s;
        }

        function playChordWithFrequencies(frequencies, duration = 1.0) {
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

        function playChordByName(chordName) {
            try {
//const scale = Tonal.Scale.get("C major"); // Obtém a escala de Dó Maior
const scalechords = Tonal.Scale.scaleChords("C major");
window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'scalechords: ' + scalechords}));
window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'Chords harm: ' + Tonal.Key.majorKey("C").chords}));
window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'Chords harm function: ' + Tonal.Key.majorKey("C").chordsHarmonicFunction}));
                // Usa o Tonal.js para obter as notas do acorde (ex: ["C4", "E4", "G4"])
                let chordToPlay = chordName;
window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'Recebido2 chordName: ' + chordName}));
                let normalized = normalizeChordName(chordName);
window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', data: 'normalized: ' + normalized }));

                // Se o nome do acorde for apenas uma nota (ex: "C", "F#"), Tonal.js pode não
                // reconhecê-lo como um acorde maior. Adicionamos "major" para garantir.
                //Chord.tokenize("C7")
window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'chordToPlay: ' + Tonal.Chord.get(normalized).notes}));
                //window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'chordToPlay: ' + normalized}));
                const notes = Tonal.Chord.get(normalized).notes.map(n => Tonal.Note.simplify(n) + '4');
//window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'notes: ' + notes}));
                // Converte as notas em frequências
                const frequencies = notes.map(Tonal.Note.freq);
//window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log',data: 'frequencies: ' + frequencies}));
                playChordWithFrequencies(frequencies);
            } catch(e) {
                // Envia um log de volta para o React Native em caso de erro
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'log',
                  data: 'Exception: ' + e.message
                }));
            }
        }

        // CORRETO: receber mensagens do React Native
        document.addEventListener("message", function(event) {
          const data = JSON.parse(event.data);
          if (data.chord) {
            playChordByName(data.chord);
          }
        });
      </script>
    </body>
  </html>
`;

  const playSound = (chord: string) => {
    // Envia o NOME do acorde para a WebView. O Tonal.js fará o resto.
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({ chord }));
    }
  };

  // --- Geração Dinâmica de Acordes ---
  // Usamos useMemo para evitar recalcular os acordes a cada renderização,
  // apenas quando a tonalidade (key) ou o modo (mode) mudarem.
  const chordsByKey = useMemo(() => {
    let scaleChords: string[];
    if (mode === 'major') {
      scaleChords = Tonal.Key.majorKey(key).chords;
      console.log('scaleChords: ', scaleChords);
      let cds = Tonal.Scale.scaleChords(mode);
      return {
        tonic: [scaleChords[0], `${scaleChords[2]}`, `${scaleChords[5]}`],
        subdominant: [scaleChords[1], `${scaleChords[3]}`],
        dominant: [scaleChords[4], `${scaleChords[6]}`],
        relatives: ["6M? bemol", "4m", "7m bemol", "2 dim 7", "2M 7", `${key}${cds[0]}`,`${key}${cds[1]}`,`${key}${cds[2]}`,`${key}${cds[3]}`,`${key}${cds[4]}`,`${key}${cds[5]}`,]
      };
    } else {
      // Lógica para modo menor (natural)
      scaleChords = Tonal.Key.minorKey(key).natural.chords;
      console.log('scaleChords: ', scaleChords);
      //console.log('Cm: '+Tonal.Key.minorKey("Cm").chordsHarmonicFunction);
      return {
        tonic: [scaleChords[0], `${scaleChords[2]}`, `${scaleChords[5]}`],
        subdominant: [scaleChords[1], `${scaleChords[3]}`],
        dominant: [scaleChords[4], `${scaleChords[6]}`], // Acorde menor no modo natural
        relatives: [scaleChords[2], scaleChords[5], scaleChords[6]],
      };
    }
  }, [key, mode]);

  // Função para receber mensagens da WebView (para debugging)
  const onWebViewMessage = (event: any) => {
    const message = JSON.parse(event.nativeEvent.data);
    if (message.type === 'log') {
      console.log('[WebView Log]:', message.data);
    } else {
      console.log('[WebView Other]:', message);
    }
  };

  // Lista de todas as notas para o seletor de tonalidade
  const chromaticKeys = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const modeOptions = [
    { label: 'Maior', value: 'major' },
    { label: 'Menor', value: 'minor' },
  ];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={backgroundStyle}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <View style={styles.topBarContainer}>
          <View style={styles.topBarRowSingle}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setKeyPickerVisible(true)}>
              <Text style={styles.controlText}>🎵 Tom: [{key} ▼]</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setModePickerVisible(true)}>
              <Text style={styles.controlText}>Modo: [{mode === 'major' ? 'Maior' : 'Menor'} ▼]</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.controlButton}>
              <Text style={styles.controlText}>Complex.: [Básico ▼]</Text>
            </TouchableOpacity>
            <Text style={styles.controlText}>🔊 Vol.: [===---]</Text>
            <Text style={styles.controlText}>⏱️ Duração: [2s ▼]</Text>
            <TouchableOpacity style={styles.controlButton}>
              <Text style={styles.controlText}>🔁 Auto-Progressão: ON</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.container}>
          <ChordRow
            label="TÔNICAS"
            chords={chordsByKey.tonic}
            color="green"
            onChordPress={playSound}
          />
          <ChordRow
            label="SUBDOMINANTES"
            chords={chordsByKey.subdominant}
            color="blue"
            onChordPress={playSound}
          />
          <ChordRow
            label="DOMINANTES"
            chords={chordsByKey.dominant}
            color="red"
            onChordPress={playSound}
          />
          <ChordRow
            label="DISPONÍVEIS/EMPRESTIMO/SUBSTITUIÇÃO"
            chords={chordsByKey.relatives}
            color="gold"
            onChordPress={playSound}
          />
        </View>
        {/* WebView invisível que funciona como nosso motor de áudio */}
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: audioHtml, baseUrl: '' }}
          onMessage={onWebViewMessage}
          allowFileAccess={true}
          mediaPlaybackRequiresUserAction={false}
          style={{ height: 0, width: 0, position: 'absolute' }}
        />
        {/* Modal para Seleção de Tonalidade */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={isKeyPickerVisible}
          onRequestClose={() => {
            setKeyPickerVisible(!isKeyPickerVisible);
          }}>
          <Pressable style={styles.modalOverlay} onPress={() => setKeyPickerVisible(false)}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Escolha a Tonalidade</Text>
              <View style={styles.keyPickerContainer}>
                {chromaticKeys.map(k => (
                  <TouchableOpacity
                    key={k}
                    style={styles.keyPickerButton}
                    onPress={() => {
                      setKey(k);
                      setKeyPickerVisible(false);
                    }}>
                    <Text style={styles.keyPickerButtonText}>{k}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Pressable>
        </Modal>
        {/* Modal para Seleção de Modo */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={isModePickerVisible}
          onRequestClose={() => {
            setModePickerVisible(!isModePickerVisible);
          }}>
          <Pressable style={styles.modalOverlay} onPress={() => setModePickerVisible(false)}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Escolha o Modo</Text>
              <View style={styles.keyPickerContainer}>
                {modeOptions.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    style={styles.keyPickerButton}
                    onPress={() => {
                      setMode(opt.value);
                      setModePickerVisible(false);
                    }}>
                    <Text style={styles.keyPickerButtonText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  topBarContainer: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    backgroundColor: '#f8f8f8',
  },
  topBarRowSingle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    flexWrap: 'wrap', // Permite que os itens quebrem para a próxima linha se não houver espaço
  },
  controlButton: {
    // Para tornar o texto clicável
  },
  controlText: {
    fontSize: 14,
    color: '#333',
  },
  chordSection: {
    marginVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    width: 135, // Largura fixa para o rótulo
    textAlign: 'left', // Alinha o texto à direita
    marginRight: 15,
    color: '#333',
  },
  chordRow: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 10 },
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
  // Estilos do Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 35,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  keyPickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  keyPickerButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    margin: 5,
    borderRadius: 10,
    minWidth: 60,
    alignItems: 'center',
  },
  keyPickerButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default App;
