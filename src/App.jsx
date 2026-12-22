import React, { useState, useEffect, lazy, Suspense } from 'react';

// Import core view components
import HomeView from './components/lobby/HomeView.jsx';
import {Brand} from './components/ui/GameUI.jsx';
const Login=lazy(()=>import('./components/Login.jsx'));
const Register=lazy(()=>import('./components/Register.jsx'));
const Lobby=lazy(()=>import('./components/Lobby.jsx'));
const GameRoom=lazy(()=>import('./components/GameRoom.jsx'));
const AdminPanel=lazy(()=>import('./components/AdminPanel.jsx'));
const PracticeRoom=lazy(()=>import('./components/PracticeRoom.jsx'));

export default function App() {
  const [screen, setScreen] = useState('home');
  const [loginTarget, setLoginTarget] = useState('lobby');
  const [player, setPlayer] = useState(null);
  const [memberId, setMemberId] = useState('');
  const [activeRoomId, setActiveRoomId] = useState('');

  // Home and practice work without Firebase; fetch the login screen quietly once the page is idle.
  useEffect(() => {
    const timer = setTimeout(() => { import('./components/Login.jsx').catch(() => {}); }, 2500);
    return () => clearTimeout(timer);
  }, []);

  function handleLoginSuccess(playerObj, userMemberId) {
    setPlayer(playerObj);
    setMemberId(userMemberId);
    setScreen(loginTarget);
  }

  function handleRegisterSuccess() {
    setScreen('login');
  }

  async function handleLogout() {
    const {auth} = await import('./online.js');
    await auth.signOut();
    sessionStorage.clear();
    setPlayer(null);
    setMemberId('');
    setScreen('login');
  }

  function handleEnterRoom(roomId) {
    setActiveRoomId(roomId);
    setScreen('game-room');
  }

  function handleExitRoom() {
    setScreen('lobby');
    setActiveRoomId('');
  }

  function handleEnterPractice() {
    setScreen('practice');
  }

  // ฝึกกับ AI จากหน้าแรกได้ทันที ไม่ต้องสมัคร/ล็อกอิน (ชิปฝึกไม่เกี่ยวกับบัญชีจริง)
  function handleGuestPractice() {
    if (!player) setPlayer({ name: 'มือใหม่', avatar: '🦊', chips: 0, guest: true });
    setScreen('practice');
  }

  function handleExitPractice() {
    if (player?.guest) {
      setPlayer(null);
      setScreen('home');
      return;
    }
    setScreen('lobby');
  }

  return (
    <div className="app-container game-ui"><Suspense fallback={<div className="game-loading" role="status"><Brand/><span>กำลังเตรียมโต๊ะ…</span></div>}>
      {screen === 'home' && <HomeView onStart={() => {setLoginTarget('lobby');setScreen('login');}} onPractice={handleGuestPractice}/>}
      {screen === 'login' && (
        <Login
          onBack={() => setScreen('home')}
          onPractice={handleGuestPractice}
          onLoginSuccess={handleLoginSuccess}
          navigateToRegister={() => setScreen('register')}
          navigateToAdmin={() => setScreen('admin')}
        />
      )}

      {screen === 'register' && (
        <Register
          onRegisterSuccess={handleRegisterSuccess}
          navigateToLogin={() => setScreen('login')}
          onPractice={handleGuestPractice}
        />
      )}

      {screen === 'lobby' && (
        <Lobby
          player={player}
          memberId={memberId}
          onEnterRoom={handleEnterRoom}
          onEnterPractice={handleEnterPractice}
          onLogout={handleLogout}
        />
      )}

      {screen === 'game-room' && (
        <GameRoom
          player={player}
          memberId={memberId}
          roomId={activeRoomId}
          onExit={handleExitRoom}
        />
      )}

      {screen === 'practice' && (
        <PracticeRoom
          player={player}
          onExit={handleExitPractice}
        />
      )}

      {screen === 'admin' && (
        <AdminPanel
          onBack={() => setScreen('login')}
        />
      )}
    </Suspense></div>
  );
}
