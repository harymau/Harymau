-- Reference data. Calculation results are never seeded.
insert into public.system_registry (id, name, family, status, sort_order) values
  ('western','Western Astrology','Astrology','available',10),
  ('jyotish','Vedic Astrology (Jyotish)','Astrology','available',20),
  ('bazi','BaZi (Four Pillars)','Chinese Metaphysics','available',30),
  ('chinese-zodiac','Chinese Zodiac & Lunar Calendar','Chinese Metaphysics','available',40),
  ('zi-wei','Zi Wei Dou Shu','Chinese Metaphysics','partial',50),
  ('kua','Feng Shui Kua (Eight Mansions)','Chinese Metaphysics','available',60),
  ('nine-star-ki','Nine Star Ki','Japanese / Chinese Metaphysics','partial',70),
  ('human-design','Human Design','Modern Synthesis','partial',80),
  ('numerology','Numerology (Pythagorean & Chaldean)','Numerology','available',90),
  ('name-analysis','Name Analysis (Abjad & Gematria)','Numerology','available',95),
  ('primbon','Javanese Weton (Primbon)','Javanese Calendar','available',100),
  ('mayan','Maya Calendar','Mesoamerican Calendar','available',110),
  ('tarot','Tarot Birth Cards','Tarot','available',120),
  ('moon-phase','Moon Phase at Birth','Astronomy','available',130),
  ('celtic-tree','Celtic Tree Astrology','Modern','research_required',200),
  ('egyptian','Egyptian Astrology','Modern','research_required',210),
  ('tibetan','Tibetan Astrology (Kalachakra)','Tibetan','research_required',220),
  ('javanese-lunar','Javanese Lunar Calendar (Sultan Agung)','Javanese Calendar','research_required',230),
  ('birthstone','Birthstones & Birth Flowers','Folk Tradition','not_supported',240)
on conflict (id) do update set name = excluded.name, status = excluded.status;

insert into public.ephemeris_metadata (name, version, frame, url) values
  ('Astronomy Engine','2.1.19','Geocentric apparent, true ecliptic of date','https://github.com/cosinekitty/astronomy')
on conflict do nothing;

insert into public.products (id, name, description, amount, currency) values
  ('full_report_pdf','Full Birth Intelligence Report (PDF)','Complete multi-system report, password-protected PDF licensed to the buyer.',49000,'IDR'),
  ('yearly_report_pdf','Yearly Cycles Report (PDF)','Annual cycles for one selected year, password-protected PDF.',29000,'IDR')
on conflict (id) do update set amount = excluded.amount, name = excluded.name;

insert into public.scheduled_jobs (id, schedule) values
  ('link-check','0 3 * * *'),
  ('research-refresh','0 4 * * 1')
on conflict do nothing;
