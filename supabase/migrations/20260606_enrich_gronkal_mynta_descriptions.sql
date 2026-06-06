-- Applied to the live Supabase project on 2026-06-06 via MCP apply_migration.
-- These two plants live in the base catalog (DB, seeded by migration, not in any
-- data/plants/*.records.json), so this file is the version-controlled record of
-- the content change — re-running it is idempotent.
--
-- SEO motivation: GSC showed gronkal/mynta buried at pos ~50 for core "odla/
-- plantera X" intent while their auto-generated FAQ entries ranked well. The
-- descriptions are restructured into "## " section headings (rendered as <h2>
-- on the catalog page) so they read as complete growing guides. All facts are
-- web-verified (Jordbruksverket, Wexthuset, Odla.nu, Weibulls); spacing is kept
-- in pure kvadratodling terms (1 planta/ruta).

update public.plants set description = $desc$Grönkål är pallkragens hårdaste arbetare — en planta per ruta som skördas hela hösten och vintern. Den klarar temperaturer ner till -10 °C utan skydd, och bladen blir sötare efter första frosten när kylan omvandlar stärkelse till socker.

## Sådd och förkultivering
Försås inomhus 4–6 veckor före utplantering. Frön sås 1 cm djupt och gror vid 15–20 °C på 5–10 dagar — robusta plantor utan krångel på fönsterbrädan.

## Två omgångar: huvud- och vinterskörd
För huvudskörd: så i april och plantera ut i maj–juni. För vinterskörd: så i juli och plantera ut i augusti. Den senare omgången är klassisk svensk metod — fyll luckorna när sommarplantorna är klara.

## Plantering i pallkragen
En planta per ruta. Grönkål vill ha kalkrik, mullrik jord med pH över 7 — det motverkar klumprotsjuka. Mulcha generöst efter plantering.

## Skötsel
Vattna regelbundet och gödsla halvvägs in i säsongen.

## Skadegörare och skydd
Kålfjäril är värsta fienden — vita fjärilar vars ägg blir gröna larver som äter bladen till grunden. Skydda med fiberduk eller insektsnät redan från utplantering, och plocka ägg och larver för hand vid få plantor.

## Goda och dåliga grannar
Goda grannar är lök, vitlök, rödbeta, dill och gräslök. Undvik tomat, jordgubbe och övriga kålväxter, som delar samma sjukdomar.

## Sorter
'Halbhoher Grüner Krauser' är en traditionell, finkrusig sort med god smak. 'Redbor' ger rödlila blad som är lite sötare och mildare. Grönkål är tvåårig — den ger bladskörd första året och går i blom det andra.

## Skörd och övervintring
Skördas löpande från cirka 55 dagar. Plocka de yttre bladen och låt toppskottet stå kvar så fortsätter plantan producera. Vinterskörd tas direkt från plantan — frostiga blad är fortfarande söta och ätbara.$desc$
where slug = 'gronkal';

update public.plants set description = $desc$Mynta är pallkragens energiska perenn — en mycket härdig örtväxt som klarar hela Sverige och kommer tillbaka år efter år. Den växer snabbt och sprider sig villigt, så ge den gärna en egen sida av pallkragen; annars tar den lätt över allt.

## Plantering
Plantera småplantor (köpta eller delade från befintliga) på våren eller hösten. Frö är möjligt men långsamt och otillförlitligt. Den trivs i fuktig, väldränerad jord i soligt till halvskuggigt läge.

## Begränsa spridningen
Plantera myntan i en kruka som sänks ner i pallkragen — då stannar rötterna inom området. Alternativet är att dela plantan varje år och kasta hälften.

## Skötsel
Lättskött perenn. Mulcha för att hålla fukten och toppdressa varje vår. Klipp ner i mars för fräsch ny tillväxt. Övervintrar perfekt — dra inte upp plantan på hösten.

## Sorter
Det finns dussintals sorter: pepparmynta (klassisk för te), spearmint/grönmynta (mildare, tuggummi-smak), äppelmynta (mildare) och chokladmynta. Alla sköts på samma sätt.

## Skörd och användning
Skördas löpande från maj till oktober. Klipp av blomställningarna för att hålla bladskörden igång — blommande mynta ger mindre och bittrare blad. Färska blad är fina i te, mojito, tabbouleh och lammgrytor; torka i buntar i skugga så håller smaken i ett år.

## Goda och dåliga grannar
Goda grannar är kål (myntan avskräcker kålfjärilen), tomat och rödbeta. Undvik andra mynt-sorter (de korsbefruktar och tappar karaktär), persilja och kamomill.$desc$
where slug = 'mynta';
