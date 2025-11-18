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
  chordData,
  onPress,
}: {
  chordData: { name: string; color: string };
  onPress: (chord: string) => void;
}) => (
  <TouchableOpacity
    style={[styles.chordButton, { backgroundColor: chordData.color }]}
    onPress={() => onPress(chordData.name)}>
    <Text style={styles.buttonText}>{chordData.name}</Text>
  </TouchableOpacity>
);

const ChordRow = ({
  label,
  chords,
  onChordPress,
}: {
  label: string;
  chords: { name: string; color: string }[];
  onChordPress: (chord: string) => void;
}) => (
  <View style={styles.chordSection}>
    <Text style={styles.sectionTitle}>{label}</Text>
    <View style={styles.chordRow}>
      {chords.map(chordData => (
        <ChordButton key={chordData.name} chordData={chordData} onPress={onChordPress} />
      ))}
    </View>
  </View>
);

function App() {
  const webViewRef = useRef<WebView>(null);
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  // --- Estados para os controles da Top Bar ---
  const [key, setKey] = useState('C');
  const [mode, setMode] = useState('major'); // 'major' ou 'minor'
  const [isKeyPickerVisible, setKeyPickerVisible] = useState(false);
  const [isModePickerVisible, setModePickerVisible] = useState(false);
  const [addSeventh, setAddSeventh] = useState(false);
  const [addNinth, setAddNinth] = useState(false);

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
                // Reabilitando logs para depuração
                window.ReactNativeWebView.postMessage(JSON.stringify({type: 'log', data: 'Recebido para tocar: ' + chordName}));

                // Usa o Tonal.js para obter as notas do acorde (ex: ["C4", "E4", "G4"])
                let chordToPlay = chordName;
                // A normalização foi removida pois a lógica agora está mais robusta no lado do React Native
                // let normalized = normalizeChordName(chordName);
                // window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'log', data: 'Normalizado para: ' + normalized }));

                // Se o nome do acorde for apenas uma nota (ex: "C", "F#"), Tonal.js pode não
                // reconhecê-lo como um acorde maior. Adicionamos "major" para garantir.
                //Chord.tokenize("C7")
                const chordData = Tonal.Chord.get(chordToPlay);
                if (chordData.empty) {
                  throw new Error('Acorde inválido ou vazio: ' + chordToPlay);
                }

                const notes = chordData.notes.map(n => Tonal.Note.simplify(n) + '4');
                // Converte as notas em frequências
                const frequencies = notes.map(Tonal.Note.freq);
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
    const processChord = (chordName: string) => {
      const chord = Tonal.Chord.get(chordName);
      if (chord.empty) return chordName; // Retorna o original se não for um acorde válido

      // Se a nona estiver habilitada, adiciona '9' ao tipo do acorde (ex: 'maj7' -> 'maj9')
      if (addNinth) {
        // Tonal.js geralmente entende a adição do '9' para criar o acorde correto (ex: Cmaj7 -> Cmaj9)
        return chord.tonic + chord.type + '9';
      }

      if (!addSeventh) {
        // Se o acorde tiver 4 notas (ex: Cmaj7 -> C,E,G,B), remove a 4ª (a sétima)
        if (chord.notes.length >= 4) {
          const triadNotes = chord.notes.slice(0, 3); // Pega C, E, G
          const detectedChord = Tonal.Chord.detect(triadNotes); // Detecta o acorde a partir das notas
          return detectedChord[0] || chord.name; // Retorna o primeiro resultado (ex: "C") ou o nome original
        }
      }
      return chordName;
    };

    let scaleChords: string[];
    // Subtrai um tom e meio (1.5) da tônica. 1.5 = 3 semitons (uma terça menor)
    //const sextaGrauTônica = Tonal.transpose(key, '-3 semitones'); // Transpõe para "A" (Lá)

    // Constrói o acorde menor a partir dessa nova tônica
    // const acordeSextoGrau = Tonal.chord.get([
    //   sextaGrauTônica + 'm', // "Am" (Lá menor)
    // ]);
    //console.log(key);
    if (mode === 'major') {
      scaleChords = Tonal.Key.majorKey(key).chords;
      const allModalParallelChords = Tonal.Key.minorKey(key).natural.chords;

      // Separa os acordes do modo paralelo por função
      const parallelTonics = [allModalParallelChords[0], allModalParallelChords[2], allModalParallelChords[5]];
      const parallelSubdominants = [allModalParallelChords[1], allModalParallelChords[3]];
      const parallelDominants = [allModalParallelChords[4], allModalParallelChords[6]];
      const remainingModalChords = allModalParallelChords.filter(
        c => !parallelTonics.includes(c) && !parallelSubdominants.includes(c) && !parallelDominants.includes(c),
      );

      // 2. Dominantes secundários (V de algum acorde, V/X avançar uma quinta a partir de X).
      // São acordes dominantes que não pertencem ao campo harmônico, mas resolvem para algum grau diatônico.
      // Seria recuar em quintas, o V/I já existe como G7 e o V/vii na pratica nao é usado.
      let secundaryDominants = Tonal.Scale.get(key + " " + mode).notes.map(note => note + "7")
      // Na prática é remover os graus 4 e 5.
      secundaryDominants.splice(3, 2);
      //console.log(secundaryDominants);

      // 3. Relativos secundários / Acordes diminutos secundários
      // São diminutos que levam a um acorde do campo harmônico.
      // Exemplo em C maior:
      // VIIº/II → C#º7
      // VIIº/V → F#º7
      // VIIº/VI → G#º7
      // Eles normalmente resolvem meio tom acima.

      // 4. SubV (Trítono substituto)
      // Substitui o acorde dominante pelo acorde meio tom acima (ex. Cb) do dominante original.
      // Ex.: Em vez de G7 (dominante de C), usar Db7.
      let subV = Tonal.transpose(key, "m2") + "7";//m2??? 1s nao funfou, talvez "1 semitone"
      //console.log("subV: " + subV);
      // Característica: som jazzy, cromático.
      // 5. Acordes cromáticos / Alterados
      // Acordes alterados fazem aumento/diminuição de notas por cromatismo:
      // Acordes com #5, b9, #9, b13
      // Dominantes alterados como G7#5, G7b9, G7#9
      // Usado muito em jazz e bossa nova.

      // 🎵 6. Acordes por semitom (approach chords)
      // Acordes que chegam meio tom acima/abaixo do acorde alvo.
      // Ex.: Antes de C:
      // C#7 → C
      // B7 → C
      // São acordes de aproximação cromática.

      // 🎵 7. Acordes aumentados e diminutos inteiros
      // Não pertencem a um campo harmônico específico e funcionam como tensão.
      // Ex.: Acorde aumentado (C+)
      // Acorde diminuto simétrico (Cº7 → simétrico em terças menores)

      // 8. Acordes da função paralela (T, SD, D transformados)
      // ♭III como tônica paralela: (Ebm)
      // ♭VI como subdominante paralelo: (Ab)
      // ♭II (acorde napolitano): (Db) T?. Muito usado como preparação para V.

//       Empréstimo modal do iv (subdominante menor)
// ou 🎵 Substituição do IV por iv

      return {
        // Tônica (I grau), Relativos (iii, vi)
        tonic: [
          ...[scaleChords[0], scaleChords[2], scaleChords[5]].map(c => ({ name: processChord(c), color: 'green' })),
          ...parallelTonics.map(c => ({ name: processChord(c), color: 'gold' }))
        ],
        // Subdominante (IV grau), Relativo (ii)
        subdominant: [
          ...[scaleChords[3], scaleChords[1]].map(c => ({ name: processChord(c), color: 'blue' })),
          ...parallelSubdominants.map(c => ({ name: processChord(c), color: 'gold' })),
        ],
        // Dominantes primários (vermelho) e secundários (amarelo) na mesma linha
        dominant: [
          { name: processChord(scaleChords[4]), color: 'red' },
          { name: processChord(scaleChords[6]), color: 'red' },
          { name: processChord(subV), color: 'gold' },
          ...secundaryDominants.map(c => ({ name: processChord(c), color: 'gold' })),
          ...parallelDominants.map(c => ({ name: processChord(c), color: 'gold' })),
        ],
        // Acordes de empréstimo modal e substitutos (exemplo)
        //relatives: [...remainingModalChords, subV].map(c => ({ name: c, color: 'gold' })),
      };
    } else {
      // Lógica para modo menor (natural)
      scaleChords = Tonal.Key.minorKey(key).natural.chords;
      return {
        tonic: [scaleChords[0], scaleChords[2], scaleChords[5]].map(c => ({ name: processChord(c), color: 'green' })),
        subdominant: [scaleChords[1], scaleChords[3]].map(c => ({ name: processChord(c), color: 'blue' })),
        dominant: [scaleChords[4], scaleChords[6]].map(c => ({ name: processChord(c), color: 'red' })),
        relatives: [scaleChords[2], scaleChords[5], scaleChords[6]].map(c => ({ name: processChord(c), color: 'gold' })),
      };
    }
  }, [key, mode, addSeventh, addNinth]);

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

  const handleNinthToggle = () => {
    const newAddNinth = !addNinth;
    setAddNinth(newAddNinth);
    if (newAddNinth) {
      setAddSeventh(true); // Ativa a sétima junto com a nona
    }
  };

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
        <View style={styles.mainContent}>
          <View style={styles.container}>
            <ChordRow
              label="TÔNICAS"
              chords={chordsByKey.tonic}
              onChordPress={playSound}
            />
            <ChordRow
              label="SUBDOMINANTES"
              chords={chordsByKey.subdominant}
              onChordPress={playSound}
            />
            <ChordRow
              label="DOMINANTES"
              chords={chordsByKey.dominant}
              onChordPress={playSound}
            />
          </View>
          <View style={styles.rightColumn}>
            <View style={styles.extensionButtonsContainer}>
              <TouchableOpacity
                style={[styles.extensionButton, addSeventh && styles.extensionButtonActive]}
                onPress={() => setAddSeventh(!addSeventh)}>
                <Text style={styles.extensionButtonText}>+7</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.extensionButton, addNinth && styles.extensionButtonActive]}
                onPress={handleNinthToggle}>
                <Text style={styles.extensionButtonText}>+9</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  mainContent: {
    flex: 1,
    flexDirection: 'row',
  },
  container: {
    flex: 1,
    padding: 10,
    paddingRight: 5,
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
  rightColumn: {
    width: 80,
    padding: 10,
    justifyContent: 'flex-start', // Alinha os botões no topo
    alignItems: 'center',
  },
  extensionButtonsContainer: {
    gap: 15, // Espaço entre os botões de extensão
  },
  extensionButton: {
    backgroundColor: '#a0a0a0',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4, // Sombra para Android
    shadowColor: '#000', // Sombra para iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  extensionButtonActive: {
    backgroundColor: '#2196F3',
  },
  extensionButtonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
});

export default App;
