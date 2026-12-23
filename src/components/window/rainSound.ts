"use client";
import { useSyncExternalStore } from "react";

// Rain you can hear, made from noise, so there is no sound file to load. Off unless this browser turned it on.
const KEY = "focusflow:rain-sound";
const listeners = new Set<() => void>();
const isOn = () => localStorage.getItem(KEY) === "on";

export function setRainSound(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((listener) => listener());
}

export function useRainSound(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isOn,
    () => false,
  );
}

/** Starts the rain softly and returns the function that lets it fade away. */
export function playRain(): () => void {
  const audio = new AudioContext();
  const seconds = 6;
  const buffer = audio.createBuffer(2, audio.sampleRate * seconds, audio.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1;
      low += (noise - low) * 0.06;
      // A soft bed, with single drops hitting the glass on top.
      data[i] = low * 1.5 + noise * 0.05 + (Math.random() < 0.0004 ? noise * 0.45 : 0);
    }
  }
  const rain = audio.createBufferSource();
  rain.buffer = buffer;
  rain.loop = true;
  const tone = audio.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 5200;
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0, audio.currentTime);
  volume.gain.linearRampToValueAtTime(0.32, audio.currentTime + 2.5);
  rain.connect(tone).connect(volume).connect(audio.destination);
  rain.start();
  return () => {
    volume.gain.cancelScheduledValues(audio.currentTime);
    volume.gain.setTargetAtTime(0, audio.currentTime, 0.5);
    setTimeout(() => void audio.close(), 2500);
  };
}
