import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Alert,
  Vibration,
} from 'react-native';

const GRID_SIZE = 3;
const TOTAL_TILES = GRID_SIZE * GRID_SIZE;
const GOAL = [...Array(TOTAL_TILES - 1).keys()].map(i => i + 1).concat(0);

function isSolvable(arr) {
  let inversions = 0;
  const flat = arr.filter(x => x !== 0);
  for (let i = 0; i < flat.length; i++)
    for (let j = i + 1; j < flat.length; j++)
      if (flat[i] > flat[j]) inversions++;
  return inversions % 2 === 0;
}

function isGoal(arr) {
  return arr.every((v, i) => v === GOAL[i]);
}

function canMove(tileIdx, emptyIdx) {
  const tr = Math.floor(tileIdx / GRID_SIZE), tc = tileIdx % GRID_SIZE;
  const er = Math.floor(emptyIdx / GRID_SIZE), ec = emptyIdx % GRID_SIZE;
  return Math.abs(tr - er) + Math.abs(tc - ec) === 1;
}

function shuffleBoard() {
  let arr;
  do {
    arr = [...GOAL].sort(() => Math.random() - 0.5);
  } while (!isSolvable(arr) || isGoal(arr));
  return arr;
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function App() {
  const [tiles, setTiles] = useState(shuffleBoard());
  const [emptyIdx, setEmptyIdx] = useState(() => shuffleBoard().indexOf(0));
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [won, setWon] = useState(false);
  const [bestScore, setBestScore] = useState(null);

  useEffect(() => {
    let interval;
    if (running) {
      interval = setInterval(() => setSeconds(s => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [running]);

  const newGame = useCallback(() => {
    const board = shuffleBoard();
    setTiles(board);
    setEmptyIdx(board.indexOf(0));
    setMoves(0);
    setSeconds(0);
    setRunning(false);
    setWon(false);
  }, []);

  const handleTile = useCallback((idx) => {
    if (won) return;
    if (!canMove(idx, emptyIdx)) return;

    Vibration.vibrate(30);
    setRunning(true);

    setTiles(prev => {
      const next = [...prev];
      next[emptyIdx] = next[idx];
      next[idx] = 0;

      const newEmpty = idx;
      setEmptyIdx(newEmpty);
      setMoves(m => {
        const newMoves = m + 1;
        if (isGoal(next)) {
          setRunning(false);
          setWon(true);
          setBestScore(prev => {
            const score = { moves: newMoves, time: seconds + 1 };
            if (!prev || newMoves < prev.moves) return score;
            return prev;
          });
          setTimeout(() => Alert.alert('🎉 Puzzle Solved!', `Moves: ${newMoves}\nTime: ${formatTime(seconds + 1)}`, [
            { text: 'Play again', onPress: newGame }
          ]), 300);
        }
        return newMoves;
      });

      return next;
    });
  }, [emptyIdx, won, seconds, newGame]);

  const tileColor = (val, idx) => {
    if (val === 0) return styles.tileEmpty;
    if (canMove(idx, emptyIdx)) return styles.tileMovable;
    return styles.tileDefault;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAF9" />
      <View style={styles.container}>

        <Text style={styles.title}>Sliding Puzzle</Text>
        <Text style={styles.subtitle}>Arrange tiles 1–8 in order</Text>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{moves}</Text>
            <Text style={styles.statLbl}>moves</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{formatTime(seconds)}</Text>
            <Text style={styles.statLbl}>time</Text>
          </View>
          {bestScore && (
            <View style={styles.stat}>
              <Text style={styles.statVal}>{bestScore.moves}</Text>
              <Text style={styles.statLbl}>best</Text>
            </View>
          )}
        </View>

        <View style={styles.grid}>
          {tiles.map((val, idx) => (
            <TouchableOpacity
              key={idx}
              style={[styles.tile, tileColor(val, idx)]}
              onPress={() => handleTile(idx)}
              activeOpacity={val === 0 ? 1 : 0.7}
              disabled={val === 0}
            >
              {val !== 0 && (
                <Text style={[
                  styles.tileText,
                  canMove(idx, emptyIdx) && styles.tileTextMovable
                ]}>
                  {val}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {won && (
          <View style={styles.winBadge}>
            <Text style={styles.winText}>Solved!</Text>
          </View>
        )}

        <TouchableOpacity style={styles.btn} onPress={newGame}>
          <Text style={styles.btnText}>New game</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          Tap a highlighted tile to slide it
        </Text>

      </View>
    </SafeAreaView>
  );
}

const TILE_SIZE = 96;
const TILE_GAP = 8;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAFAF9',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#1A1A18',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#888780',
    marginTop: -12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 32,
    backgroundColor: '#F1EFE8',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 16,
  },
  stat: {
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontSize: 22,
    fontWeight: '600',
    color: '#1A1A18',
  },
  statLbl: {
    fontSize: 12,
    color: '#888780',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: TILE_SIZE * GRID_SIZE + TILE_GAP * (GRID_SIZE - 1),
    gap: TILE_GAP,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileDefault: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D3D1C7',
  },
  tileMovable: {
    backgroundColor: '#E6F1FB',
    borderWidth: 1,
    borderColor: '#85B7EB',
  },
  tileEmpty: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  tileText: {
    fontSize: 30,
    fontWeight: '500',
    color: '#2C2C2A',
  },
  tileTextMovable: {
    color: '#0C447C',
  },
  winBadge: {
    backgroundColor: '#EAF3DE',
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#97C459',
  },
  winText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#3B6D11',
  },
  btn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D3D1C7',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 10,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1A1A18',
  },
  hint: {
    fontSize: 13,
    color: '#B4B2A9',
    textAlign: 'center',
  },
});
