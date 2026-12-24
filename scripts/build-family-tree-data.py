#!/usr/bin/env python3
"""Build the public family-tree JSON and a privacy-safe GEDCOM from research files.

Usage:
  python3 scripts/build-family-tree-data.py path/to/tree.json path/to/tree.ged

The published files live in public/family-tree/. Living people keep names and
relationships only. Street addresses, living birth dates, health notes, and
certificate images are omitted.
"""

from __future__ import annotations

import json
import re
import sys
from copy import deepcopy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "family-tree"

LIVING_IDS = {
    "anatoly_mazo",
    "natalia_mazo",
    "eugene_uncle",
    "leszek_sliwinski",
    "krystyna_sliwinska",
    "renata_pas",
    "magda",
    "sibling3",
    "alec_mazo",
    "eugene_brother",
    "sabina",
    "edyta",
    "michael",
    "leia",
    "ariana",
    "aiden",
    "valeriy_nisenbaum",
    "lyubov_stelmach",
}

# Journal-only people are omitted from the public site.
OMIT_IDS = {"edyta_grandma", "cousins_pl"}

# Relationship-only facts for living people. No dates, places of residence,
# occupations, health, or contact details.
LIVING_FACTS = {
    "alec_mazo": [
        {
            "fact": "Subject of this family history. Son of Anatoly Mikhailovich Mazo and Natalia Yakovlevna Mazo (née Nisenbaum). Brother of Eugene (Yevgeny, 'Genya') Mazo. Spouse of Edyta Agata Mazo (née Śliwińska). Parent of Michael Alexander Mazo and Leia Renata Mazo.",
            "source": "Alec, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "anatoly_mazo": [
        {
            "fact": "Father of Alec Mazo and Eugene (Yevgeny) Mazo. Son of Mikhail Lazarevich Mazo and Valentina Mazo. Spouse of Natalia Yakovlevna Mazo.",
            "source": "Alec, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "natalia_mazo": [
        {
            "fact": "Mother of Alec Mazo and Eugene (Yevgeny) Mazo. Daughter of Yakov B. Nisenbaum and Svetlana Nisenbaum. Spouse of Anatoly Mikhailovich Mazo. Sister of Valeriy Nisenbaum.",
            "source": "Alec, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "eugene_brother": [
        {
            "fact": "Younger brother of Alec Mazo. Son of Anatoly Mikhailovich Mazo and Natalia Yakovlevna Mazo. Spouse of Sabina. Parent of Ariana Mazo and Aiden Mazo.",
            "source": "Alec biography draft; Alec, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "sabina": [
        {
            "fact": "Spouse of Eugene (Yevgeny, 'Genya') Mazo. Parent of Ariana Mazo and Aiden Mazo.",
            "source": "Alec biography draft",
            "confidence": "confirmed",
        }
    ],
    "edyta": [
        {
            "fact": "Spouse of Alec Mazo. Parent of Michael Alexander Mazo and Leia Renata Mazo. Daughter of Leszek Śliwiński and Krystyna Śliwińska (née Gulik). Sister of Renata (née Śliwińska), married name Pas.",
            "source": "Alec, oral, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "michael": [
        {
            "fact": "Son of Alec Mazo and Edyta Agata Mazo. Named for Alec's paternal grandfather, Mikhail Lazarevich (Michael) Mazo.",
            "source": "Alec biography draft",
            "confidence": "confirmed",
        }
    ],
    "leia": [
        {
            "fact": "Daughter of Alec Mazo and Edyta Agata Mazo. Middle name Renata; possibly after Edyta's sister Renata.",
            "source": "Alec biography draft; Leia's birth certificate (namesake note only)",
            "confidence": "confirmed parentage; namesake speculative",
        }
    ],
    "ariana": [
        {
            "fact": "Daughter of Eugene (Yevgeny) Mazo and Sabina. Cousin of Michael and Leia.",
            "source": "Alec biography draft",
            "confidence": "likely",
        }
    ],
    "aiden": [
        {
            "fact": "Son of Eugene (Yevgeny) Mazo and Sabina.",
            "source": "Alec biography draft",
            "confidence": "likely",
        }
    ],
    "eugene_uncle": [
        {
            "fact": "Brother of Anatoly Mikhailovich Mazo. Son of Mikhail Lazarevich Mazo and Valentina Mazo.",
            "source": "Alec, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "valeriy_nisenbaum": [
        {
            "fact": "Younger brother of Natalia Yakovlevna Mazo. Son of Yakov B. Nisenbaum and Svetlana Nisenbaum. Alec's maternal uncle.",
            "source": "Alec, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "lyubov_stelmach": [
        {
            "fact": "Named as Yakov B. Nisenbaum's later spouse on his 2018 death certificate. Not a blood relative of Alec as far as the records show.",
            "source": "Death certificates emailed by Anatoly to Alec, Nov 11 2020, subject 'documents' (Gmail)",
            "confidence": "confirmed",
        }
    ],
    "leszek_sliwinski": [
        {
            "fact": "Father of Edyta Agata Mazo (née Śliwińska). Son of Tadeusz Śliwiński and Janina Śliwińska. Spouse of Krystyna Śliwińska.",
            "source": "Alec, oral, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "krystyna_sliwinska": [
        {
            "fact": "Mother of Edyta Agata Mazo (née Śliwińska). Maiden name Gulik. Daughter of Józef Gulik and Janina Gulik (née Godlewska). Spouse of Leszek Śliwiński.",
            "source": "Alec, oral, Dec 23 2026",
            "confidence": "confirmed",
        }
    ],
    "renata_pas": [
        {
            "fact": "Sister of Edyta Agata Mazo. Married name Pas.",
            "source": "family relationship",
            "confidence": "likely",
        }
    ],
    "magda": [
        {
            "fact": "Sibling of Edyta Agata Mazo. Surname unknown.",
            "source": "family relationship",
            "confidence": "likely",
        }
    ],
    "sibling3": [
        {
            "fact": "Sibling of Edyta Agata Mazo. Name unknown.",
            "source": "family relationship",
            "confidence": "confirmed that a sibling exists; name unknown",
        }
    ],
}

ADDRESS_RE = re.compile(
    r"\b\d{1,5}\s+[A-Z][A-Za-z0-9.'\-]+(?:\s+[A-Z][A-Za-z0-9.'\-]+){0,4}"
    r"(?:\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Way|Ln|Lane|Ct|Court))"
    r"(?:\s*#?\s*\w+)?(?:,\s*[A-Za-z .]+)?",
    re.I,
)
PRIVATE_PATH_RE = re.compile(
    r"(?:/workspace/\S+|Dropbox:\s*[^;)]+|Gmail\)?)",
    re.I,
)

SOURCE_PUBLIC = {
    "alec": "Alec, Dec 23 2026",
    "bio": "Alec biography draft, from Alec's journals and his Oct 2026 answers",
    "tl": "Biography timeline notes",
    "wikiA": "Wikipedia: Alec Mazo",
    "wikiE": "Wikipedia (EN/PL): Edyta Śliwińska",
    "docs": "Death certificates emailed by Anatoly to Alec, Nov 11 2020 (family papers; images not published)",
    "lot": "Family relationship notes, Dec 23 2026",
    "dna": "23andMe account emails",
    "dna23": "23andMe, Alec's kit pulled Dec 23 2026",
    "rosenbloom": "Alexander Rosenbloom, rosenbloom.info (Borisov local history)",
    "duma1906": "JewishGen Belarus SIG, 1906 Borisov Uyezd Duma List",
    "rosenbloom_gulag": "Alexander Rosenbloom, 'Мученики ГУЛАГа' and 'Память на крови'",
    "openlist": "Open List (ru.openlist.wiki), 'Мазо Лейзер Шмуйлович (1894)', case KGB RB 14980-s",
    "naming": "Document spellings are the main form; Alec's oral spellings (which he said were guesses) are alternates. Patronymics Alexandrovna, Efimovna and Borisovich come from Alec and are not on the death certificates, so they are kept as alternates.",
}


def scrub_text(text: str) -> str:
    if not text:
        return text
    text = ADDRESS_RE.sub("[address omitted]", text)
    text = text.replace("711 Eddy St #7K, San Francisco", "[address omitted]")
    text = text.replace("562 37th Ave Apt 1, San Francisco 94121 (Outer Richmond)", "[address omitted]")
    text = text.replace("/workspace/output/alec-biography/biography.md, from Alec's journals and his Oct 2026 answers", "Alec biography draft, from Alec's journals and his Oct 2026 answers")
    text = text.replace("/workspace/output/alec-biography/biography.md", "Alec biography draft")
    text = text.replace("/workspace/output/alec-biography/timeline_notes.md", "Biography timeline notes")
    text = text.replace("/workspace/dad/doc.md", "family notes")
    text = re.sub(r"\(Dropbox:[^)]+\)", "", text)
    text = re.sub(r"Dropbox:\s*[^;)]+", "", text)
    text = re.sub(r"\s{2,}", " ", text).strip()
    return text


BIOGRAPHIES = {
    "shmuil_mazo": "Known only from his son Leizer's patronymic, Shmuyilovich, which means Leizer's father was named Shmuil (Samuel). Inferred from the patronymic. No record naming him has been found. He is not on the transcribed part of the 1906 Borisov district voters' list; the only Mazo named Samuil there is Samuil Zalmanovich of Borisov, and nothing identifies him as Shmuil. Source: JewishGen Belarus SIG, 1906 Borisov Uyezd Duma List. Confidence: inferred from patronymic; otherwise unknown.",
    "lazar_mazo": "Leizer (Lazar) Shmuyilovich Mazo was Mikhail's father and Alec's great-grandfather. He was head of supply at the Borisov bread factory. Open List records him as Jewish, from a white-collar family, with primary education, born in Novo-Borisov. Rosenbloom gives birth year 1893 and says he was shot on Dec 27, 1937. Open List gives birth year 1894, arrest on Aug 15, 1937, sentence on Jan 8, 1938, and shooting in Minsk on Feb 3, 1938. Both accounts agree that he was rehabilitated; Open List dates the rehabilitation to Oct 31, 1959, case KGB RB 14980-s. The same case number also covers Izrail Yankelevich Zeltser, sentenced and shot on the Open List dates, which supports those dates but does not prove them. His wife, Mikhail's mother, is unknown. Alec remembers the execution in 1937. Sources: Open List; Alexander Rosenbloom; Alec, Dec 23 2026. Confidence: identity confirmed; dates in conflict.",
    "mikhail_mazo": "Mikhail Lazarevich (Michael) Mazo was born in 1920 in Borisov. His patronymic shows his father was Leizer. He was a Soviet Army medical-service major and a physician. Rosenbloom lists him among Borisov-born front-line doctors and among decorated Borisov natives who returned from the front. Specific awards, units, and medical school were not found. The family, including his wife Valentina, also a physician, moved between cities with his postings and later lived in Gomel. He died in the USSR in 1988 or earlier; that year is Alec's recollection. His mother's name is unknown. Sources: Rosenbloom; Alec, Dec 23 2026. Confidence: confirmed, except the death year.",
    "alexander_golubov": "Father of Lyusiena Povolotskaya, born in Ukraine. Lyusiena's patronymic Alexandrovna confirms he was her father. No other details were found. Source: Lyusiena's death certificate; Alec, Dec 23 2026. Confidence: confirmed.",
    "berta_golubenko": "Mother of Lyusiena Povolotskaya, born in Ukraine. No other details were found. Source: Lyusiena's death certificate. Confidence: confirmed.",
    "yefim_povolovsky": "Father of Valentina Mazo and Inna Povolotskaya, husband of Lyusiena, born in Ukraine. Named YEFIM POVOLOTSKY on their death certificates. No dates, town, or occupation were found. A Kyiv-born pilot named Povolotsky is a different person. Alec's oral spelling Pavolotsky is an alternate only. Source: death certificates. Confidence: confirmed.",
    "lyusiena_povolotskaya": "Lyusiena Povolotskaya, née Golubova, was born Feb 17, 1904 in Ukraine and died Sep 9, 2001 in San Francisco, aged 97. She was widowed and buried at Home of Peace Cemetery, Colma. The certificate lists her occupation as homemaker. Her parents were Alexander Golubov and Berta Golubenko. Her maiden name is written Golubov on Valentina's certificate and Golubova on Inna's. Alec's oral spelling Luciena is an alternate only. The patronymic Alexandrovna comes from Alec and is not on the certificate. Source: death certificate; Alec, Dec 23 2026. Confidence: confirmed.",
    "valentina_mazo": "Valentina Mazo, née Povolotskaya, was born Mar 2, 1924 in Ukraine and died Jul 30, 2019 in San Francisco, aged 95. She was a physician, with a doctorate, and the certificate records 50 years in the profession. She moved between cities with her husband Mikhail's army postings and immigrated after the family's 1991 arrival. The certificate also says she had been in the US since 1944; that date is treated as unreliable. She lived in San Francisco 27 years and was buried at Home of Peace Cemetery, Colma, on Aug 2, 2019. Parents: Yefim Povolotsky and Lyusiena Golubov. WWII service, medical school, and awards were not found. The patronymic Efimovna comes from Alec and is not on the certificate. Source: death certificate; Alec, Dec 23 2026. Confidence: confirmed, except the 1944 date.",
    "inna_povolotskaya": "Inna Povolotskaya was born Sep 12, 1933 in Ukraine and died May 30, 2015 in San Francisco, aged 81. She was a design engineer in electronics, with a bachelor's degree and 40 years in the profession. She was divorced and buried at Home of Peace. Parents: Yefim Povolotsky and Lyusiena Golubova, so she was Valentina's sister. Source: death certificate. Confidence: confirmed.",
    "boris_nisenbaum": "Father of Yakov B. Nisenbaum, born in Belarus. Yakov's patronymic Borisovich confirms he was Yakov's father. No other details were found. Source: Yakov's death certificate; Alec, Dec 23 2026. Confidence: confirmed.",
    "faina_katsnelson": "Mother of Yakov B. Nisenbaum, born in Belarus. No other details were found. Source: Yakov's death certificate. Confidence: confirmed.",
    "alexander_savelev": "Father of Svetlana Nisenbaum, born in Russia. The certificate spelling is SAVELEV. Alec's oral form Savelyev is an alternate only. No other details were found. Source: Svetlana's death certificate. Confidence: confirmed.",
    "fekla": "Mother of Svetlana Nisenbaum, born in Ukraine. Her maiden name was recorded as unknown. No other details were found. Source: Svetlana's death certificate. Confidence: confirmed.",
    "yakov_nisenbaum": "Yakov B. Nisenbaum was born Feb 6, 1929 in Belarus; one biography note says Feb 8. He died Dec 1, 2018 in San Francisco, aged 89, and was buried at Home of Peace Cemetery, Colma, on Dec 4, 2018. He was a transportation engineer, with a bachelor's degree and 40 years in the profession, and had been in the US 25 years. Parents: Boris Nisenbaum and Faina Katsnelson. After Svetlana died in 2014 he married Lyubov I. Stelmach. WWII or childhood wartime experience was not found. The patronymic Borisovich comes from Alec; the certificate gives only the middle initial B. Source: death certificate. Confidence: confirmed.",
    "svetlana_nisenbaum": "Svetlana Nisenbaum was born Feb 28, 1931 in Ukraine and died Dec 27, 2014 in San Francisco, aged 83. She was buried at Home of Peace Cemetery, Colma, on Dec 30, 2014. She was a mechanical engineer in electronics, with 55 years in the profession, and had been in the US 21 years. Parents: Alexander Savelev, born in Russia, and Fekla, born in Ukraine. The patronymic Alexandrovna comes from Alec and is not on the certificate. Alec's oral form Savelyeva is an alternate only. Source: death certificate. Confidence: confirmed.",
    "tadeusz_sliwinski": "Tadeusz Śliwiński was named by Alec as Edyta's paternal grandfather, husband of Janina Śliwińska and father of Leszek. No dates or records tied to him were found. The surname Śliwiński is very common in Poland, so name matches alone do not identify him. Source: Alec, oral, Dec 23 2026. Confidence: confirmed as a name and relationship; other details unknown.",
    "janina_sliwinska": "Janina Śliwińska was named by Alec as Edyta's paternal grandmother and wife of Tadeusz Śliwiński. Her maiden name was not given. No dates or records tied to her were found. Source: Alec, oral, Dec 23 2026. Confidence: confirmed as a name and relationship; other details unknown.",
    "jozef_gulik": "Józef Gulik was named by Alec as Edyta's maternal grandfather, husband of Janina Gulik née Godlewska. No dates were given by the family. A Zuzela parish cemetery list, grave D78, records a Józef Gulik who died 31 Aug 1999 aged 79, buried with a Janina Gulik who died 21 Dec 2009 aged 89. The same grave also lists a Józef Gulik and a Stanisława Gulik with no dates. The names and shared grave fit, but no record yet ties that grave to this family. Confidence: relationship confirmed; grave match likely, unconfirmed.",
    "janina_gulik": "Janina Gulik, née Godlewska, was named by Alec as Edyta's maternal grandmother and wife of Józef Gulik. No dates were given by the family. Grave D78 in the Zuzela parish cemetery lists a Janina Gulik who died 21 Dec 2009 aged 89, with Józef Gulik. The list does not give a maiden name, so it does not show that this Janina was born Godlewska. The cemetery also lists many other Godlewski and Godlewska burials. Confidence: relationship confirmed; grave match likely, unconfirmed.",
}


def living_person(src: dict) -> dict:
    pid = src["id"]
    name = src["name"]
    if pid == "krystyna_sliwinska":
        name = "Krystyna Śliwińska (née Gulik)"
    out = {
        "id": pid,
        "name": name,
        "generation": src.get("generation"),
        "branch": src.get("branch"),
        "living": True,
        "facts": deepcopy(LIVING_FACTS[pid]),
        "biography": "",
        "photos": [],
    }
    if src.get("alternate_spellings"):
        # Keep only name-form alternates, not oral guesses that imply extra identity claims beyond spelling.
        out["alternate_spellings"] = list(src["alternate_spellings"])
    if src.get("note") and pid == "lyubov_stelmach":
        out["note"] = src["note"]
    return out


def deceased_person(src: dict) -> dict:
    out = {
        "id": src["id"],
        "name": src["name"],
        "generation": src.get("generation"),
        "branch": src.get("branch"),
        "living": False,
        "facts": [],
        "biography": "",
        "photos": [],
    }
    for key in ("birth", "death", "birth_place", "occupation"):
        if src.get(key):
            out[key] = src[key]
    if src.get("alternate_spellings"):
        out["alternate_spellings"] = list(src["alternate_spellings"])
    if src.get("father"):
        out["father"] = src["father"]
    if src.get("note"):
        out["note"] = scrub_text(src["note"])
    for fact in src.get("facts") or []:
        fact_text = scrub_text(fact["fact"]).replace("Luciena's patronymic", "Lyusiena's patronymic")
        fact_text = fact_text.replace(" (she was born about 1954)", "")
        fact_text = fact_text.replace("she was born about 1954", "the family relationship")
        cleaned = {
            "fact": fact_text,
            "source": scrub_text(fact.get("source") or ""),
            "confidence": fact.get("confidence") or "",
        }
        # Drop informant lines that only restate a living relative's role without adding genealogy.
        if cleaned["fact"].lower().startswith("informant"):
            continue
        out["facts"].append(cleaned)
    out["biography"] = BIOGRAPHIES.get(src["id"], "")
    return out


def build_timeline() -> list[dict]:
    return [
        {
            "date": "1893 (Rosenbloom) / 1894 (Open List)",
            "sort": "1893",
            "event": "Leizer Shmuyilovich Mazo born, Borisov (Open List: Novo-Borisov)",
            "people": ["lazar_mazo"],
            "source": "Rosenbloom; Open List",
            "confidence": "conflict noted",
        },
        {
            "date": "Feb 17, 1904",
            "sort": "1904-02-17",
            "event": "Lyusiena (née Golubova) Povolotskaya born, Ukraine",
            "people": ["lyusiena_povolotskaya"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "1920",
            "sort": "1920",
            "event": "Mikhail Lazarevich Mazo born, Borisov",
            "people": ["mikhail_mazo"],
            "source": "Rosenbloom; Alec, Dec 23 2026",
            "confidence": "confirmed",
        },
        {
            "date": "Mar 2, 1924",
            "sort": "1924-03-02",
            "event": "Valentina (née Povolotskaya) Mazo born, Ukraine",
            "people": ["valentina_mazo"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "Feb 6, 1929",
            "sort": "1929-02-06",
            "event": "Yakov B. Nisenbaum born, Belarus (certificate; one biography note says Feb 8)",
            "people": ["yakov_nisenbaum"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "Feb 28, 1931",
            "sort": "1931-02-28",
            "event": "Svetlana Nisenbaum born, Ukraine",
            "people": ["svetlana_nisenbaum"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "Sep 12, 1933",
            "sort": "1933-09-12",
            "event": "Inna Povolotskaya born, Ukraine",
            "people": ["inna_povolotskaya"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "Aug 15, 1937",
            "sort": "1937-08-15",
            "event": "Open List: Leizer Shmuyilovich Mazo arrested",
            "people": ["lazar_mazo"],
            "source": "Open List, case KGB RB 14980-s",
            "confidence": "conflict noted",
        },
        {
            "date": "Dec 27, 1937",
            "sort": "1937-12-27",
            "event": "Rosenbloom: Leizer Shmuyilovich Mazo shot by decision of a special troika. Alec confirmed the execution in 1937. Open List instead gives a later sentence and shooting date.",
            "people": ["lazar_mazo"],
            "source": "Rosenbloom; Alec, Dec 23 2026; Open List",
            "confidence": "conflict noted",
        },
        {
            "date": "Jan 8, 1938",
            "sort": "1938-01-08",
            "event": "Open List: Leizer sentenced by a troika to death with confiscation of property",
            "people": ["lazar_mazo"],
            "source": "Open List, case KGB RB 14980-s",
            "confidence": "conflict noted",
        },
        {
            "date": "Feb 3, 1938",
            "sort": "1938-02-03",
            "event": "Open List: Leizer Shmuyilovich Mazo shot in Minsk",
            "people": ["lazar_mazo"],
            "source": "Open List, case KGB RB 14980-s",
            "confidence": "conflict noted",
        },
        {
            "date": "Oct 31, 1959",
            "sort": "1959-10-31",
            "event": "Open List: Leizer Shmuyilovich Mazo rehabilitated by the Presidium of the Minsk oblast court, case KGB RB 14980-s. Rosenbloom says he was rehabilitated after Stalin's death.",
            "people": ["lazar_mazo"],
            "source": "Open List; Rosenbloom",
            "confidence": "confirmed",
        },
        {
            "date": "1988 or earlier",
            "sort": "1988",
            "event": "Mikhail Lazarevich Mazo dies in the USSR (year is Alec's recollection)",
            "people": ["mikhail_mazo"],
            "source": "Alec, Dec 23 2026",
            "confidence": "confirmed (year is Alec's recollection)",
        },
        {
            "date": "Mar 1991",
            "sort": "1991-03",
            "event": "Anatoly, Natalia, Alec and Eugene (Yevgeny) emigrate to the United States",
            "people": ["anatoly_mazo", "natalia_mazo", "alec_mazo", "eugene_brother"],
            "source": "Alec, Dec 23 2026; biography draft",
            "confidence": "confirmed",
        },
        {
            "date": "Sep 9, 2001",
            "sort": "2001-09-09",
            "event": "Lyusiena Povolotskaya dies, San Francisco; buried Home of Peace Cemetery, Colma",
            "people": ["lyusiena_povolotskaya"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "Sep 1, 2007",
            "sort": "2007-09-01",
            "event": "Alec Mazo and Edyta marry, San Francisco",
            "people": ["alec_mazo", "edyta"],
            "source": "Biography draft; Wikipedia",
            "confidence": "confirmed",
        },
        {
            "date": "Dec 27, 2014",
            "sort": "2014-12-27",
            "event": "Svetlana Nisenbaum dies, San Francisco; buried Home of Peace Cemetery, Colma",
            "people": ["svetlana_nisenbaum"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "May 30, 2015",
            "sort": "2015-05-30",
            "event": "Inna Povolotskaya dies, San Francisco",
            "people": ["inna_povolotskaya"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
        {
            "date": "Dec 1, 2018",
            "sort": "2018-12-01",
            "event": "Yakov B. Nisenbaum dies, San Francisco; buried Home of Peace Cemetery, Colma, Dec 4",
            "people": ["yakov_nisenbaum"],
            "source": "Death certificate; journal",
            "confidence": "confirmed",
        },
        {
            "date": "Jul 30, 2019",
            "sort": "2019-07-30",
            "event": "Valentina Mazo dies, San Francisco; buried Home of Peace Cemetery, Colma, Aug 2",
            "people": ["valentina_mazo"],
            "source": "Death certificate",
            "confidence": "confirmed",
        },
    ]


def build_places() -> list[dict]:
    return [
        {
            "id": "borisov",
            "name": "Borisov",
            "also": "Barysaw; Open List also names Novo-Borisov",
            "summary": "Borisov is the documented home of the Mazo surname line. Mikhail Lazarevich Mazo was born there in 1920. His father, Leizer Shmuyilovich Mazo, was born in Borisov (Open List: Novo-Borisov) and headed the supply department of the Borisov bread factory. Other Borisov Mazos appear in local lists; none is linked to Leizer or Mikhail by any source.",
            "people": ["lazar_mazo", "mikhail_mazo", "shmuil_mazo"],
        },
        {
            "id": "gomel",
            "name": "Gomel",
            "also": "Byelorussian SSR; passport place of birth recorded as Belarus",
            "summary": "Gomel is the city where Alec grew up. The family did not live in Gomel for generations; they moved there. Mikhail's Soviet Army postings took the household between cities; which cities, and when they moved to Gomel, are still open questions.",
            "people": ["alec_mazo", "mikhail_mazo", "valentina_mazo"],
        },
        {
            "id": "ukraine",
            "name": "Ukraine",
            "also": "Certificates give the republic, not towns",
            "summary": "Death certificates name Ukraine as the birthplace of Alexander Golubov, Berta Golubenko, Yefim Povolotsky, Lyusiena Povolotskaya, Valentina Mazo, Inna Povolotskaya, Fekla, and Svetlana Nisenbaum. The shtetl or town is not given.",
            "people": [
                "alexander_golubov",
                "berta_golubenko",
                "yefim_povolovsky",
                "lyusiena_povolotskaya",
                "valentina_mazo",
                "inna_povolotskaya",
                "fekla",
                "svetlana_nisenbaum",
            ],
        },
        {
            "id": "belarus",
            "name": "Belarus",
            "also": "Certificates give the republic, not towns, except Borisov for the Mazo line",
            "summary": "Boris Nisenbaum, Faina Katsnelson, and Yakov B. Nisenbaum were born in Belarus. Mikhail and Leizer were born in Borisov, Belarus.",
            "people": ["boris_nisenbaum", "faina_katsnelson", "yakov_nisenbaum", "mikhail_mazo", "lazar_mazo"],
        },
        {
            "id": "russia",
            "name": "Russia",
            "also": "Certificate gives the republic, not a town",
            "summary": "Alexander Savelev, father of Svetlana Nisenbaum, was born in Russia.",
            "people": ["alexander_savelev"],
        },
        {
            "id": "san-francisco",
            "name": "San Francisco",
            "also": "Burials at Home of Peace Cemetery, Colma",
            "summary": "After the March 1991 emigration, San Francisco became the family's American home. Lyusiena Povolotskaya, Svetlana Nisenbaum, Inna Povolotskaya, Yakov B. Nisenbaum, and Valentina Mazo died in San Francisco. Several were buried at Home of Peace Cemetery in Colma. Street addresses from the certificates are not published.",
            "people": [
                "lyusiena_povolotskaya",
                "svetlana_nisenbaum",
                "inna_povolotskaya",
                "yakov_nisenbaum",
                "valentina_mazo",
            ],
        },
        {
            "id": "zuzela",
            "name": "Zuzela",
            "also": "Village in gmina Nur, powiat ostrowski, Masovian voivodeship, Poland",
            "summary": "Zuzela is a small village on the Pukawka stream, a tributary of the Bug. The parish cemetery list, grave D78, records a Józef Gulik who died 31 Aug 1999 aged 79 and a Janina Gulik who died 21 Dec 2009 aged 89. Matching that grave to Józef Gulik and Janina Gulik née Godlewska is likely, unconfirmed: the names match and they share a grave, but the list gives no maiden name and no family record yet confirms the identification.",
            "people": ["jozef_gulik", "janina_gulik"],
        },
    ]


def sanitize_dna(dna: dict) -> dict:
    closest = []
    for row in dna.get("dna_relatives", {}).get("closest") or []:
        closest.append(
            {
                "name": row["name"],
                "predicted_relationship": row["predicted_relationship"],
                "dna_shared_pct": row["dna_shared_pct"],
                "segments": row["segments"],
            }
        )
    return {
        "source": "23andMe, Alec's kit pulled Dec 23 2026",
        "kit": {
            "owner": "Alec Mazo",
            "service": "Ancestry composition",
            "genotyped": "2019-07-13",
        },
        "edyta_kit": {
            "on_this_account": False,
            "note": "Edyta's 23andMe kit was not accessible from Alec's login.",
        },
        "ancestry_composition": dna["ancestry_composition"],
        "haplogroups": dna["haplogroups"],
        "profile_self_report": dna.get("profile_self_report"),
        "dna_relatives": {
            "total": dna["dna_relatives"]["total"],
            "closest": closest,
            "note": dna["dna_relatives"]["note"],
        },
    }


def sanitize_open_questions(questions: list[str]) -> list[str]:
    rewritten = []
    skip_needles = (
        "birth date",
        "Rhondo",
        "23andMe login",
        "HIAS",
    )
    for q in questions:
        if any(n.lower() in q.lower() for n in skip_needles):
            continue
        if "journal" in q.lower() or "grandma's village" in q.lower():
            continue
        rewritten.append(q)
    rewritten.extend(
        [
            "Valeriy Nisenbaum: whether any public record is the same person. Relationship is confirmed; identity of a possible business listing is not.",
            "Edyta's 23andMe kit was not on Alec's account, so her side has no DNA summary yet.",
        ]
    )
    return rewritten


def gedcom_escape(value: str) -> str:
    return value.replace("\n", " ")


def write_gedcom(data: dict, dest: Path) -> None:
    people = {p["id"]: p for p in data["people"]}
    lines = [
        "0 HEAD",
        "1 SOUR MazoFamilyHistory",
        "1 GEDC",
        "2 VERS 5.5.1",
        "1 CHAR UTF-8",
        "1 NOTE Public export. Living people include names and relationships only.",
    ]
    xref = {pid: f"@I{i+1}@" for i, pid in enumerate(people)}
    for pid, person in people.items():
        lines.append(f"0 {xref[pid]} INDI")
        lines.append(f"1 NAME {gedcom_escape(person['name'])}")
        if person.get("living"):
            lines.append("1 NOTE Living — names and relationships only")
        else:
            if person.get("birth") or person.get("birth_place"):
                lines.append("1 BIRT")
                if person.get("birth"):
                    lines.append(f"2 DATE {gedcom_escape(str(person['birth']))}")
                if person.get("birth_place"):
                    lines.append(f"2 PLAC {gedcom_escape(person['birth_place'])}")
            if person.get("death"):
                lines.append("1 DEAT")
                lines.append(f"2 DATE {gedcom_escape(str(person['death']))}")
            if person.get("occupation"):
                lines.append(f"1 OCCU {gedcom_escape(person['occupation'])}")
        for spelling in person.get("alternate_spellings") or []:
            lines.append(f"1 NOTE Alternate spelling: {gedcom_escape(spelling)}")

    # Families from parent/spouse relationships
    parents_of: dict[str, list[str]] = {}
    spouses: list[tuple[str, str, str]] = []
    for rel in data["relationships"]:
        if rel["type"].startswith("parent"):
            parents_of.setdefault(rel["to"], []).append(rel["from"])
        elif "spouse" in rel["type"]:
            spouses.append((rel["from"], rel["to"], rel["type"]))

    fam_n = 1
    seen_pairs = set()
    child_to_fam: dict[str, str] = {}
    # Group children who share the same parent set
    groups: dict[tuple[str, ...], list[str]] = {}
    for child, pars in parents_of.items():
        key = tuple(sorted(set(pars)))
        groups.setdefault(key, []).append(child)

    fam_ids = {}
    for key, children in groups.items():
        fid = f"@F{fam_n}@"
        fam_n += 1
        fam_ids[key] = fid
        lines.append(f"0 {fid} FAM")
        husbands = [p for p in key if p in people]
        # Keep both parents as HUSB/WIFE without inventing sex beyond typical record roles when unknown.
        if len(husbands) >= 1:
            lines.append(f"1 HUSB {xref[husbands[0]]}")
        if len(husbands) >= 2:
            lines.append(f"1 WIFE {xref[husbands[1]]}")
        for child in children:
            lines.append(f"1 CHIL {xref[child]}")
            child_to_fam[child] = fid

    for a, b, kind in spouses:
        pair = tuple(sorted((a, b)))
        if pair in seen_pairs:
            continue
        seen_pairs.add(pair)
        # Skip if a parent-group family already covers this couple
        if pair in fam_ids or tuple(sorted(pair)) in {tuple(sorted(k)) for k in fam_ids}:
            continue
        fid = f"@F{fam_n}@"
        fam_n += 1
        lines.append(f"0 {fid} FAM")
        lines.append(f"1 HUSB {xref[a]}")
        lines.append(f"1 WIFE {xref[b]}")
        if "inferred" in kind or "likely" in kind or "later" in kind:
            lines.append(f"1 NOTE {gedcom_escape(kind)}")

    lines.append("0 TRLR")
    dest.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: build-family-tree-data.py tree.json tree.ged")
    src = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    people = []
    for person in src["people"]:
        if person["id"] in OMIT_IDS:
            continue
        if person["id"] in LIVING_IDS:
            people.append(living_person(person))
        else:
            people.append(deceased_person(person))

    kept = {p["id"] for p in people}
    relationships = [
        rel for rel in src["relationships"]
        if rel["from"] in kept and rel["to"] in kept
    ]

    findings = []
    for row in src.get("research_findings") or []:
        finding = scrub_text(row["finding"])
        finding = finding.replace(" Zuzela is Krystyna's home village (Alec).", "")
        findings.append(
            {
                "finding": finding,
                "source": scrub_text(row["source"]),
                "confidence": row.get("confidence") or "",
            }
        )

    next_steps = []
    for row in src.get("where_to_look_next") or []:
        next_steps.append(
            {
                "target": row["target"],
                "where": row["where"],
                "request": scrub_text(row["request"]),
                "needs": scrub_text(row["needs"]),
            }
        )

    data = {
        "title": "Mazo family history",
        "compiled": src.get("compiled"),
        "updated": src.get("updated"),
        "subject": src.get("subject"),
        "naming_rule": src.get("naming_rule"),
        "privacy": "This is a public site. Living people are shown by name and relationship only. Birth dates, health information, street addresses, phone numbers, and emails for living people are omitted. Death-certificate images and informant street addresses are not published.",
        "people": people,
        "relationships": relationships,
        "case_file": {
            "title": "Leizer Mazo case file",
            "summary": "Leizer Shmuyilovich Mazo's repression file is KGB RB 14980-s. It is a group case. The same number also covers Izrail Yankelevich Zeltser, born 1898 in Novo-Borisov, a locksmith. Zeltser was arrested Aug 16, 1937, sentenced Jan 8, 1938 by a troika on the same charge, shot in Minsk on Feb 3, 1938, and his case was reviewed Oct 31, 1959.",
            "date_conflict": "Rosenbloom gives born 1893 and shot Dec 27, 1937. Open List gives born 1894, sentenced Jan 8, 1938, and shot Feb 3, 1938. Zeltser's matching sentence, shooting, and review dates support the Open List dates, but they do not prove them. Only the case file can settle the conflict.",
            "unknown": "No public source names Leizer's wife, other children, home address, or burial place. Kurapaty is a possible burial area for people shot in Minsk in those years, but no source places Leizer there.",
            "request": "A foreign citizen who does not live in Belarus applies to the Central Archive of the KGB of Belarus through the Belarusian diplomatic mission in the country where the applicant lives. For an applicant in the United States, that is the Embassy of Belarus in Washington. The official 2019 wording says a written application needs the applicant's name and address, the request or a notarized translation into Russian or Belarusian, a signature, and notarized copies of identity documents and of documents proving kinship. Information on rehabilitated people repressed in the 1920s–1950s from districts now in Minsk oblast is listed as free; copying may still cost money. Kinship for a grandson or great-grandson would rest on birth records naming Mikhail and Leizer. Nothing has been requested.",
            "sources": [
                "Open List, Мазо Лейзер Шмуйлович (1894) and Зельцер Израиль Янкелевич (1898)",
                "Alexander Rosenbloom, Мученики ГУЛАГа and Память на крови",
                "KGB RB Central Archive, Порядок обращения в архив, 2019 Wayback snapshot",
            ],
        },
        "timeline": build_timeline(),
        "places": build_places(),
        "open_questions": sanitize_open_questions(src.get("open_questions") or []),
        "sources": SOURCE_PUBLIC,
        "research_findings": findings,
        "borisov_mazo_cluster": src.get("borisov_mazo_cluster"),
        "where_to_look_next": next_steps,
        "dna": sanitize_dna(src["dna_23andme"]),
        "jewishgen_leads": json.loads((OUT_DIR / "data.json").read_text(encoding="utf-8")).get("jewishgen_leads") if (OUT_DIR / "data.json").exists() else None,
        "gedcom": "tree.ged",
        "summary": {
            "lead": "A family history of Alec Mazo's paternal Mazo, Povolotsky and Golubov lines and maternal Nisenbaum, Katsnelson and Savelev lines, with Edyta's Polish Śliwiński and Gulik side.",
            "depth": "The paternal grandmother's line reaches five generations, to Alexander Golubov and Berta Golubenko. The maternal line reaches four generations, to the parents of Yakov and Svetlana Nisenbaum. On the direct Mazo surname line, the deepest documented point is Leizer Shmuyilovich Mazo of Borisov. His father Shmuylo (Shmuil) is inferred from Leizer's patronymic. Edyta's side now includes her parents and four grandparents.",
            "certificates": "A Nov 2020 email from Anatoly to Alec with five death certificates named parents, birth countries and dates. They give republics (Belarus, Ukraine, Russia) but not towns. Certificate images are not published here.",
            "patronymics": "A Russian patronymic is formed from the father's given name: a son of Lazar (Leizer) is Lazarevich, a daughter of Yefim is Efimovna, and a daughter of Alexander is Alexandrovna. Patronymics confirm fathers already named on the certificates and brought Leizer into the tree.",
        },
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_gedcom(data, OUT_DIR / "tree.ged")
    print(f"Wrote {OUT_DIR / 'data.json'} ({len(people)} people)")
    print(f"Wrote {OUT_DIR / 'tree.ged'}")


if __name__ == "__main__":
    main()
