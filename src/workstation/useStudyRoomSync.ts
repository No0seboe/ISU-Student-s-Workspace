import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudyRoomState } from './types';

const ROOM_STORAGE_PREFIX = 'isu_workstation_room_';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 4; i += 1) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ISU-${part}`;
}

function createInitialRoom(roomCode: string, memberName: string): StudyRoomState {
  return {
    roomCode,
    roomName: 'Roxas BSIT Study Sprint',
    members: [memberName, 'Aira Santos', 'Kevin Reyes'],
    scratchpad:
      '## Shared Sprint Notes\n- Goal: Finish IT 204 BFS/DFS trace tables before 9 PM.\n- Key tip: Queue stores level-order neighbors; mark visited on enqueue.\n- Ask about GE 1064 essay rubric after next Pomodoro break.',
    tasks: [
      {
        id: 'rt-1',
        title: 'Verify BFS complexity proof & edge cases',
        assignee: memberName,
        done: false,
      },
      {
        id: 'rt-2',
        title: 'Summarize Cooley Looking-Glass Self examples',
        assignee: 'Aira Santos',
        done: true,
      },
      {
        id: 'rt-3',
        title: 'Format APA 7th citations for NSTP proposal',
        assignee: 'Kevin Reyes',
        done: false,
      },
    ],
    timerRunning: false,
    timerSecondsLeft: 25 * 60,
    timerDurationSeconds: 25 * 60,
    updatedAt: Date.now(),
  };
}

function loadRoom(code: string, memberName: string): StudyRoomState {
  try {
    const raw = window.localStorage.getItem(`${ROOM_STORAGE_PREFIX}${code}`);
    if (raw) {
      const parsed = JSON.parse(raw) as StudyRoomState;
      if (!parsed.members.includes(memberName)) {
        parsed.members = [memberName, ...parsed.members];
      }
      return parsed;
    }
  } catch {
    // Fallback to fresh room
  }
  return createInitialRoom(code, memberName);
}

/**
 * Clean state hook structured for drop-in Firebase Firestore real-time sync.
 * Currently syncs instantaneously across open browser tabs via BroadcastChannel + localStorage.
 */
export function useStudyRoomSync(studentName: string) {
  const [roomCode, setRoomCode] = useState<string>(() => {
    try {
      return window.localStorage.getItem('isu_workstation_active_room') || 'ISU-4829';
    } catch {
      return 'ISU-4829';
    }
  });

  const [room, setRoom] = useState<StudyRoomState>(() => loadRoom(roomCode, studentName));
  const channelRef = useRef<BroadcastChannel | null>(null);

  const persistAndBroadcast = useCallback((nextRoom: StudyRoomState) => {
    try {
      window.localStorage.setItem(
        `${ROOM_STORAGE_PREFIX}${nextRoom.roomCode}`,
        JSON.stringify(nextRoom)
      );
      window.localStorage.setItem('isu_workstation_active_room', nextRoom.roomCode);
    } catch {
      // Ignore storage errors
    }
    if (channelRef.current) {
      channelRef.current.postMessage(nextRoom);
    }
  }, []);

  const updateRoom = useCallback(
    (updater: (prev: StudyRoomState) => StudyRoomState) => {
      setRoom((prev) => {
        const next = { ...updater(prev), updatedAt: Date.now() };
        persistAndBroadcast(next);
        return next;
      });
    },
    [persistAndBroadcast]
  );

  // Switch or join room
  const joinRoom = useCallback(
    (rawCode: string) => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) return;
      setRoomCode(normalized);
      const loaded = loadRoom(normalized, studentName);
      setRoom(loaded);
      persistAndBroadcast(loaded);
    },
    [studentName, persistAndBroadcast]
  );

  const createNewRoom = useCallback(() => {
    const code = generateRoomCode();
    setRoomCode(code);
    const fresh = createInitialRoom(code, studentName);
    setRoom(fresh);
    persistAndBroadcast(fresh);
    return code;
  }, [studentName, persistAndBroadcast]);

  // Listen to BroadcastChannel for live multi-tab sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(`isu-study-room-${roomCode}`);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<StudyRoomState>) => {
      if (event.data && event.data.roomCode === roomCode) {
        setRoom((prev) =>
          event.data.updatedAt > prev.updatedAt ? event.data : prev
        );
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [roomCode]);

  // Synced group Pomodoro countdown ticker
  useEffect(() => {
    if (!room.timerRunning) return;
    const id = window.setInterval(() => {
      setRoom((prev) => {
        if (!prev.timerRunning) return prev;
        if (prev.timerSecondsLeft <= 1) {
          const doneState = {
            ...prev,
            timerRunning: false,
            timerSecondsLeft: prev.timerDurationSeconds,
            updatedAt: Date.now(),
          };
          persistAndBroadcast(doneState);
          return doneState;
        }
        return { ...prev, timerSecondsLeft: prev.timerSecondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [room.timerRunning, persistAndBroadcast]);

  return {
    room,
    roomCode,
    joinRoom,
    createNewRoom,
    updateRoom,
  };
}
