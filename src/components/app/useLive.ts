"use client";
// 앱 시안 공용: 날씨·행사·서울시 실시간 혼잡을 한 번 불러와 공유
import { useEffect, useState } from "react";
import { fetchCityLive, type CityItem } from "@/lib/cityLive";
import { loadEvents, type CultureEvent } from "@/lib/events";
import { loadWeather, type WeatherData } from "@/lib/weather";

export function useLive() {
  const [wx, setWx] = useState<WeatherData | null>(null);
  const [events, setEvents] = useState<CultureEvent[]>([]);
  const [city, setCity] = useState<CityItem[] | null>(null);
  useEffect(() => {
    void loadWeather().then(setWx);
    void loadEvents().then(setEvents);
    const load = () =>
      fetchCityLive()
        .then(setCity)
        .catch(() => setCity((c) => c ?? []));
    void load();
    const id = window.setInterval(() => document.visibilityState === "visible" && void load(), 5 * 60000);
    return () => window.clearInterval(id);
  }, []);
  return { wx, events, city };
}
