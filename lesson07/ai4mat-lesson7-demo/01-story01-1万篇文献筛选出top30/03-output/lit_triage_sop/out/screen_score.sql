
CREATE OR REPLACE TABLE judged AS
WITH base AS (
  SELECT *, coalesce(title_norm, '') AS ti, coalesce(abstract_norm, '') AS ab,
         CAST(try_cast(year AS INTEGER) AS INTEGER) AS yr,
         coalesce(title_norm, '') || ' ' || coalesce(abstract_norm, '') AS ta
  FROM papers
), flagged AS (
  SELECT *,
    CASE
      WHEN regexp_matches(ti, $$electrochem\w*|electrocatal\w*|electroreduction|electrolys\w*|\bco2rr\b|photoelectro\w*$$) THEN 'electro'
      WHEN regexp_matches(ti, $$photocatal\w*|photoreduction|solar-driven|photochemical$$) THEN 'photo'
      WHEN regexp_matches(ti, $$\bplasma\b|plasma-$$) THEN 'plasma'
      WHEN regexp_matches(ti, $$enzymatic|biocatal\w*|microbial|whole-cell$$) THEN 'bio'
    END AS mode_title,
    CASE
      WHEN regexp_matches(ti, $$methanol oxidation$$) THEN 'oxidation'
      WHEN regexp_matches(ti, $$fuel cell|\bdmfc\b|\bpemfc\b|\bsofc\b|direct methanol fuel$$) THEN 'fuel_cell'
      WHEN regexp_matches(ti, $$biodiesel$$) THEN 'biodiesel'
      WHEN regexp_matches(ti, $$steam reforming|autothermal reforming|dry reforming$$) THEN 'reforming'
      WHEN regexp_matches(ti, $$combustion|\bengine\b|\bengines\b|ignition|\bflame\b$$) THEN 'combustion'
      WHEN regexp_matches(ti, $$pervaporation|membrane separation|cross-?over|permeation$$) THEN 'separation'
      WHEN regexp_matches(ti, $$methanol-to-olefin|\bmto\b|\bmth\b|formaldehyde|methyl formate$$) THEN 'mto'
      WHEN regexp_matches(ti, $$as (a )?solvent|solvent for|mobile phase$$) THEN 'solvent'
    END AS hard_title,
    CASE WHEN regexp_matches(ab, $$electrochem\w*|electrocatal\w*|electroreduction|electrolys\w*|\bco2rr\b|photoelectro\w*|photocatal\w*|photoreduction|solar-driven|photochemical|\bplasma\b|plasma-|enzymatic|biocatal\w*|microbial|whole-cell$$) THEN 1 ELSE 0 END AS mode_in_abstract
  FROM base
)
SELECT *,
  CASE
    WHEN NOT regexp_matches(ta, $$methanol$$) THEN 'excluded:no_methanol'
    WHEN mode_title IS NOT NULL AND mode_title NOT IN ('thermal') THEN 'excluded:mode:' || mode_title
    WHEN hard_title IS NOT NULL THEN 'excluded:hard:' || hard_title
    WHEN NOT regexp_matches(ta, $$syngas|syn-?gas|synthesis gas|synthetic gas|water[- ]gas|co2 hydrogenation|co hydrogenation|co/co2|co2-co|co2-rich|coal[- ]derived|carbon dioxide hydrogenation|hydrogenation of co2|co2 conversion|hydrogenation to methanol$$) THEN 'excluded:topic2'
    WHEN NOT regexp_matches(ta, $$methanol synthesis|methanol production|methanol formation|methanol selectivity|methanol yield|production of methanol|to methanol|into methanol|methanol from$$) THEN 'excluded:intent'
    ELSE 'included'
  END AS stage
FROM flagged;

CREATE OR REPLACE TABLE scored AS
WITH cat AS (
  SELECT *,
    CASE WHEN regexp_matches(ti, $$\bni-?ga\b|\bco-?cu\b|\bpd-?cu\b|\bau-?cu\b|\bau-?ag\b|\bpd-?in\b|\bpd-?zn\b|\bpdzn\b|\bcu-?co\b|intermetallic$$) THEN 'Bimetallic'
      WHEN regexp_matches(ti, $$\bpd\b|palladium|\bpd/$$) THEN 'Pd'
      WHEN regexp_matches(ti, $$\bin2o3\b|indium oxide|indium-oxide$$) THEN 'In2O3'
      WHEN regexp_matches(ti, $$\bcu\b[^.]{0,30}\bzn\b|\bzn\b[^.]{0,30}\bcu\b|\bcuznal\b|\bcza\b|cu/zno|cu-zno|cuo[^.]{0,10}zno|copper[- ]zinc|cu-based|copper-based$$) THEN 'CuZn'
      WHEN regexp_matches(ti, $$(\bcu\b|copper)[^.]{0,30}(zro2|al2o3|ceo2|ga2o3|sio2|tio2)|(zro2|al2o3|ceo2|ga2o3|sio2|tio2)[^.]{0,20}(\bcu\b|copper)|\bcuo\b|\bcu/zro2\b$$) THEN 'CuOther'
      WHEN regexp_matches(ti, $$\bzno\b|zinc oxide|zn/zr|zno-zro2$$) THEN 'ZnO'
      WHEN regexp_matches(ti, $$\bzro2\b|\bceo2\b|\bga2o3\b|\bal2o3\b|\btio2\b|\bsio2\b|\bzeolite$$) THEN 'OtherOxide' ELSE 'none' END AS cat_key_title,
    CASE WHEN regexp_matches(ta, $$\bni-?ga\b|\bco-?cu\b|\bpd-?cu\b|\bau-?cu\b|\bau-?ag\b|\bpd-?in\b|\bpd-?zn\b|\bpdzn\b|\bcu-?co\b|intermetallic$$) THEN 'Bimetallic'
      WHEN regexp_matches(ta, $$\bpd\b|palladium|\bpd/$$) THEN 'Pd'
      WHEN regexp_matches(ta, $$\bin2o3\b|indium oxide|indium-oxide$$) THEN 'In2O3'
      WHEN regexp_matches(ta, $$\bcu\b[^.]{0,30}\bzn\b|\bzn\b[^.]{0,30}\bcu\b|\bcuznal\b|\bcza\b|cu/zno|cu-zno|cuo[^.]{0,10}zno|copper[- ]zinc|cu-based|copper-based$$) THEN 'CuZn'
      WHEN regexp_matches(ta, $$(\bcu\b|copper)[^.]{0,30}(zro2|al2o3|ceo2|ga2o3|sio2|tio2)|(zro2|al2o3|ceo2|ga2o3|sio2|tio2)[^.]{0,20}(\bcu\b|copper)|\bcuo\b|\bcu/zro2\b$$) THEN 'CuOther'
      WHEN regexp_matches(ta, $$\bzno\b|zinc oxide|zn/zr|zno-zro2$$) THEN 'ZnO'
      WHEN regexp_matches(ta, $$\bzro2\b|\bceo2\b|\bga2o3\b|\bal2o3\b|\btio2\b|\bsio2\b|\bzeolite$$) THEN 'OtherOxide' ELSE 'none' END AS cat_key_abs
  FROM judged
), cat2 AS (
  SELECT *, CASE WHEN cat_key_title <> 'none' THEN cat_key_title ELSE cat_key_abs END AS cat_key,
         CASE WHEN cat_key_title <> 'none' THEN 'title' WHEN cat_key_abs <> 'none' THEN 'abstract' ELSE '' END AS catalyst_evidence
  FROM cat
), parts AS (
  SELECT *,
    CASE WHEN cat_key = 'Bimetallic' THEN 'Bimetallic'
      WHEN cat_key = 'Pd' THEN 'Pd-based'
      WHEN cat_key = 'In2O3' THEN 'In2O3-based'
      WHEN cat_key = 'CuZn' THEN 'Cu-based'
      WHEN cat_key = 'CuOther' THEN 'Cu-based'
      WHEN cat_key = 'ZnO' THEN 'ZnO-based'
      WHEN cat_key = 'OtherOxide' THEN 'Other-metal-oxide' ELSE 'unlabeled' END AS catalyst_level1,
    CASE WHEN cat_key = 'Bimetallic' THEN CASE WHEN regexp_matches(ta, $$ni-?ga$$) THEN 'Ni-Ga' WHEN regexp_matches(ta, $$co-?cu$$) THEN 'Co-Cu' WHEN regexp_matches(ta, $$pd-?cu$$) THEN 'Pd-Cu' WHEN regexp_matches(ta, $$au-?cu$$) THEN 'Au-Cu' WHEN regexp_matches(ta, $$au-?ag$$) THEN 'Au-Ag' WHEN regexp_matches(ta, $$pd-?in$$) THEN 'Pd-In' WHEN regexp_matches(ta, $$pd-?zn|pdzn$$) THEN 'Pd-Zn' ELSE 'Bimetallic' END
      WHEN cat_key = 'Pd' THEN CASE WHEN regexp_matches(ta, $$ga2o3$$) THEN 'Pd/Ga2O3' WHEN regexp_matches(ta, $$ceo2$$) THEN 'Pd/CeO2' WHEN regexp_matches(ta, $$sio2$$) THEN 'Pd/SiO2' WHEN regexp_matches(ta, $$zno$$) THEN 'Pd/ZnO' WHEN regexp_matches(ta, $$zro2$$) THEN 'Pd/ZrO2' ELSE 'Pd-based' END
      WHEN cat_key = 'In2O3' THEN 'In2O3'
      WHEN cat_key = 'CuZn' THEN 'Cu/ZnO'
      WHEN cat_key = 'CuOther' THEN CASE WHEN regexp_matches(ta, $$zro2$$) THEN 'Cu/ZrO2' WHEN regexp_matches(ta, $$al2o3$$) THEN 'Cu/Al2O3' WHEN regexp_matches(ta, $$ceo2$$) THEN 'Cu/CeO2' WHEN regexp_matches(ta, $$ga2o3$$) THEN 'Cu/Ga2O3' WHEN regexp_matches(ta, $$sio2$$) THEN 'Cu/SiO2' WHEN regexp_matches(ta, $$tio2$$) THEN 'Cu/TiO2' ELSE 'Cu-based' END
      WHEN cat_key = 'ZnO' THEN CASE WHEN regexp_matches(ta, $$zro2$$) THEN 'ZnO/ZrO2' WHEN regexp_matches(ta, $$cr2o3$$) THEN 'ZnO/Cr2O3' ELSE 'ZnO-based' END
      WHEN cat_key = 'OtherOxide' THEN CASE WHEN regexp_matches(ta, $$zro2$$) THEN 'ZrO2' WHEN regexp_matches(ta, $$ceo2$$) THEN 'CeO2' WHEN regexp_matches(ta, $$ga2o3$$) THEN 'Ga2O3' WHEN regexp_matches(ta, $$al2o3$$) THEN 'Al2O3' WHEN regexp_matches(ta, $$tio2$$) THEN 'TiO2' WHEN regexp_matches(ta, $$sio2$$) THEN 'SiO2' WHEN regexp_matches(ta, $$zeolite$$) THEN 'Zeolite' ELSE 'Other' END
      ELSE '' END AS catalyst_level2,
    (CASE
       WHEN regexp_matches(ti, $$co2 hydrogenation|co2 to methanol|methanol from co2|hydrogenation of co2$$) THEN 25
       WHEN regexp_matches(ti, $$co hydrogenation|hydrogenation of co\b$$) THEN 18
       WHEN regexp_matches(ab, $$co2 hydrogenation|co hydrogenation|hydrogenation of co2$$) THEN 12
       ELSE 0 END) AS path_score,
    (CASE WHEN regexp_matches(ti, $$syngas|synthesis gas|water[- ]gas$$) THEN 8 ELSE 0 END) AS feed_score,
    (CASE WHEN regexp_matches(ti, $$methanol synthesis|methanol production|methanol formation$$) THEN 20
          WHEN regexp_matches(ab, $$methanol synthesis|methanol production|methanol formation$$) THEN 10
          ELSE 0 END) AS intent_score,
    (CASE WHEN regexp_matches(ti, $$catalyst$$) THEN 8 ELSE 0 END) AS catalyst_title_score,
    (CASE WHEN cat_key = 'Bimetallic' THEN 14 WHEN cat_key = 'CuZn' THEN 14
          WHEN cat_key = 'In2O3' THEN 13 WHEN cat_key = 'Pd' THEN 13
          WHEN cat_key = 'CuOther' THEN 12 WHEN cat_key = 'ZnO' THEN 12
          WHEN cat_key = 'OtherOxide' THEN 8 ELSE 0 END) AS catalyst_bonus,
    (CASE WHEN regexp_matches(ab, $$selectivity$$) THEN 6 ELSE 0 END) + (CASE WHEN regexp_matches(ab, $$space[- ]time yield|\byield\b$$) THEN 4 ELSE 0 END) + (CASE WHEN regexp_matches(ab, $$ghsv|[0-9]\s?mpa|space velocity|h2/co2$$) THEN 4 ELSE 0 END) AS perf_score,
    (CASE WHEN regexp_matches(ta, $$industrial|techno-economic|scale-up|\bpilot\b$$) THEN 6 ELSE 0 END) AS relevance_score,
    (CASE WHEN regexp_matches(ti, $$\breview\b|\badvances\b|\bprogress\b|\bperspective\b$$) THEN 10 ELSE 0 END) AS review_score,
    (CASE WHEN yr >= 2024 THEN 6 WHEN yr >= 2020 THEN 4 ELSE 0 END) AS recency_score,
    (CASE WHEN regexp_matches(ab, $$methanol oxidation|fuel cell|biodiesel$$) THEN -25 ELSE 0 END) AS softneg_score
  FROM cat2
)
SELECT *,
  (CASE WHEN stage LIKE 'excluded:mode:%'
        AND regexp_matches(ti, $$techno-economic|process (design|simulation|analysis|integration)|system(s)? analysis|exergy|4e analysis|plant|life cycle|lca|feasibility|conceptual design$$)
        THEN 1 ELSE 0 END) AS mode_borderline,
  CAST(path_score + feed_score + intent_score + catalyst_title_score + catalyst_bonus
       + perf_score + relevance_score + review_score + recency_score + softneg_score AS DOUBLE) AS score_total,
  CASE WHEN path_score > 0 THEN 1 ELSE 0 END AS pathway_hits,
  CASE WHEN cat_key <> 'none' THEN 1 ELSE 0 END AS has_catalyst
FROM parts;
