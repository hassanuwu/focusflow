"use client";
import { useSyncExternalStore } from "react";

// Off unless this browser turned it on.
const KEY = "focusflow:sound";
const listeners = new Set<() => void>();

const isOn = () => localStorage.getItem(KEY) === "on";

export function setSound(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((listener) => listener());
  playEndSound();
}

export function useSound(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isOn,
    () => false,
  );
}

/** Two soft notes, the second a fifth higher. Silent when the sound is off. */
export function playEndSound() {
  if (!isOn()) return;
  const audio = new AudioContext();
  [440, 660].forEach((frequency, i) => {
    const at = audio.currentTime + i * 0.22;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(0.12, at + 0.03);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 1.4);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 1.5);
    if (i === 1) tone.onended = () => void audio.close();
  });
}
