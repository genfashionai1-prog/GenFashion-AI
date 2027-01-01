/** Weather tool without an API key (Open-Meteo). */
export async function getWeather(city: string) {
  const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
    { signal: AbortSignal.timeout(8000) });
  if (!geo.ok) return null;
  const place = ((await geo.json()) as any)?.results?.[0];
  if (!place) return null;
  const forecast = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    "&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto", { signal: AbortSignal.timeout(8000) });
  if (!forecast.ok) return null;
  const current = ((await forecast.json()) as any)?.current;
  if (!current) return null;
  const codes: Record<number, string> = { 0: "clear sky", 1: "mostly clear", 2: "partly cloudy", 3: "overcast",
    45: "fog", 51: "light drizzle", 61: "light rain", 63: "rain", 65: "heavy rain", 71: "light snow",
    80: "rain showers", 95: "thunderstorm" };
  const temperature = typeof current.temperature_2m === "number" ? Math.round(current.temperature_2m) : null;
  return { city: place.name as string, country: place.country as string | undefined, temperature,
    summary: codes[current.weather_code as number] || "mixed weather" };
}
