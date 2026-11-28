# Calculation engine

Every module lives in `src/modules/<system>/index.ts`, implements `SystemDefinition`, and
exposes its methodology (summary, conventions, formula, references, limitations) to the UI.
Statuses: `available`, `partial`, `requires_data`, `research_required`, `not_supported`.

## Time handling (all systems)

1. Local civil date/time + IANA zone → UTC via luxon (ICU tz database, **historical offsets**).
   Tested: Jakarta 1998 = UTC+7, Jakarta 1955 = UTC+7:30, New York DST, DST-gap warning.
2. Original local time, zone and derived offset/UTC are stored separately (`birth_profiles`).
3. Unknown time → local noon is used only as a date anchor; time-dependent systems are disabled.
4. Estimated time → each system is re-run at ±60 min and flagged `timeSensitive` if its summary changes.

## Reliability matrix (I)

| System | Status | Validation | Notes / open research |
|---|---|---|---|
| Western astrology | available | Meeus worked examples (Sun 25.a, Moon 47.a, Venus 33.a) within 0.01°; house geometry invariants | Mean node only; true node pending |
| Jyotish | available | Lahiri ayanamsa at J2000 within 23.85–23.87°; dasha arithmetic | Compare against Swiss Ephemeris Lahiri (expected ≤ few arcsec) |
| BaZi | available | Day pillar anchor (2000-01-01 Wu-Wu), Li Chun boundary, Five Tigers/Rats, fixture | Yong Shen intentionally not declared |
| Chinese zodiac & lunar calendar | available | CNY 1998/1999/2023/2024/**2033**, leap months 2020 & 2023, Mid-Autumn 2024 | Pre-1645 dates proleptic |
| Feng Shui Kua | available | Kua tables incl. 5 substitution | Binary sex-based traditional formula; disabled without input |
| Nine Star Ki | partial | Year/month star tables | Energy star convention needs research |
| Zi Wei Dou Shu | partial | Classic Zi Wei placement spot checks; fixture Life Palace | Brightness, minor stars, annual chart missing |
| Human Design | partial (experimental) | Table integrity (64 gates, 36 channels), type rules | Needs comparison with a reference BodyGraph; mean node |
| Numerology | available | Life Path, master numbers, letter tables | — |
| Name analysis | available when script name given | Abjad محمد = 92, Gematria שלום = 376 | No auto-transliteration by design |
| Javanese weton | available | 17-08-1945 Jumat Legi; 14-07-2024 Minggu Pahing/Sinta; 17-07-2024 Rabu Kliwon | Sultan Agung lunar calendar research required |
| Maya calendar | available | 2012-12-21 = 13.0.0.0.0 4 Ajaw 3 K'ank'in | Correlation configurable |
| Tarot birth cards | available | Greer reduction cases | Other reductions differ |
| Moon phase | available | Astronomy Engine | — |

## Per-system strategy (C)

* **Western** — apparent geocentric longitudes (`Ecliptic(GeoVector(...))`), speed by ±12 h
  central difference (retrograde), GAST + longitude → RAMC, ASC/MC closed form, Placidus by
  iterative semi-arc trisection (fallback to Whole Sign above polar circles), aspects with orbs
  8/7/7/5, chart ruler = traditional ruler of ASC sign.
* **Jyotish** — sidereal = tropical − (Lahiri mean + Δψ); Lahiri anchored 23°15′00.658″ at
  1956-03-21 and propagated with IAU 2006 precession; whole-sign bhavas; D9 =
  floor(λ·9/30) mod 12; Vimshottari with 365.25-day years; maha/antar/pratyantar.
* **BaZi** — year from Li Chun (λ☉ = 315°), month from jie terms (λ☉ ≡ 15° mod 30°), day from
  JDN, hour by Five Rats; options for 23:00 rollover and true solar time; hidden stems, Ten
  Gods, combinations/clashes/harms/three harmonies, luck pillars (days to jie ÷ 3).
* **Chinese lunisolar calendar** — new moons and principal terms in UTC+8; month 11 contains
  the winter solstice; leap month = first month without a principal term in 13-month years.
* **Zi Wei** — Life/Body palace from lunar month and hour; Five Element Bureau from Na Yin of
  the Life palace stem-branch; Zi Wei by the bureau/day algorithm; 14 main stars; 7 auxiliary
  stars; Four Transformations; decade periods.
* **Kua / Nine Star Ki** — solar year; Kua uses sex-dependent formula with 5 → 2/8; Nine Star Ki
  keeps 5 and adds month (character) star.
* **Human Design** — design instant where λ☉ = λ☉(birth) − 88°; gate wheel starts 302° with
  Gate 41; channels → defined centres → type, authority, definition, profile, cross gates.
* **Numerology** — Pythagorean & Chaldean tables, diacritics stripped, Y configurable, masters
  kept in core numbers only.
* **Weton** — pasaran from the 1945 anchor, weekday from JDN, wuku from the 2024 Sinta anchor;
  sunset day-boundary alternative shown for births after ~18:00.
* **Maya** — JDN − correlation (default GMT 584283).

## Regression fixture

`tests/fixtures/profiles.ts` (Nur Haryanto, 1998-11-28 01:30 Asia/Jakarta, Lebakwangi) is used
only in tests: UTC 1998-11-27 18:30, BaZi 戊寅 癸亥 己卯 乙丑, Sun Sagittarius / Moon Pisces /
Ascendant Libra, weton Sabtu Pahing (neptu 18, wuku Langkir), Kua 2, Earth Tiger, Life Path 3.
Coordinates are an approximate village centroid; the geocoder should supply exact values.
