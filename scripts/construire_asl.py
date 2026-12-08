# -*- coding: utf-8 -*-
"""Construit js/asl-donnees.js : alphabet et signes de la langue des signes américaine (ASL).

Sources (licences libres, vérifiées en décembre 2026) :
  - Dessins de l'alphabet : « Sign language A.svg » … « Z.svg » (Wikimedia Commons,
    domaine public, wpclipart.com).
  - Photos des signes : Wikimedia Commons, catégorie « American Sign Language »,
    surtout User:Rodasmith (CC BY-SA 3.0 / 4.0) et Michael Aaron Cooper (CC BY-SA 4.0).
  - Déroulé des signes : traduit et adapté du Wiktionnaire anglais (section « Production »
    de chaque entrée ASL, CC BY-SA 4.0). Le titre de l'entrée est gardé dans « wikt ».

Aucun signe n'est inventé : un signe n'est ajouté que s'il a une photo libre ET une
description sourcée. Lancer :  python scripts/construire_asl.py
"""
import hashlib, json, os, urllib.parse

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LARGEUR = 330  # vignette standard de Wikimedia ; une photo plus petite est prise telle quelle

def url_commons(nom, largeur_originale=None):
    nom = nom.replace(" ", "_")
    h = hashlib.md5(nom.encode("utf-8")).hexdigest()
    q = urllib.parse.quote(nom)
    if nom.lower().endswith(".svg") or not largeur_originale or largeur_originale <= LARGEUR:
        return f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}"
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{LARGEUR}px-{q}"

def page_commons(nom):
    return "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(nom.replace(" ", "_"))

RODA3 = ("Rodasmith", "CC BY-SA 3.0")
RODA4 = ("Rodasmith", "CC BY-SA 4.0")
COOPER = ("Michael Aaron Cooper", "CC BY-SA 4.0")

# ---------------------------------------------------------------------------
# Alphabet : une main (la main dominante), comme en LSF.
# ---------------------------------------------------------------------------
ALPHABET = {
    "A": "Poing fermé, le pouce tendu contre le côté de l'index.",
    "B": "Main plate, les quatre doigts tendus et serrés vers le haut, le pouce replié en travers de la paume.",
    "C": "La main s'arrondit en forme de C, comme pour tenir un verre.",
    "D": "L'index se lève ; le majeur, l'annulaire et l'auriculaire s'arrondissent pour toucher le pouce.",
    "E": "Les doigts se replient, le bout des doigts posé sur le pouce, lui-même replié sous eux.",
    "F": "Le pouce et l'index se touchent en rond ; les trois autres doigts sont tendus et écartés.",
    "G": "L'index et le pouce, parallèles, pointent sur le côté ; les autres doigts sont repliés.",
    "H": "L'index et le majeur, tendus et serrés, pointent à l'horizontale sur le côté.",
    "I": "Poing fermé, seul l'auriculaire est levé.",
    "J": "La main en I (auriculaire levé) trace un J dans l'air : vers le bas, puis un crochet vers soi.",
    "K": "L'index pointe vers le haut, le majeur vers l'avant, et le pouce se pose entre les deux.",
    "L": "Le pouce et l'index tendus forment un L ; les autres doigts sont repliés.",
    "M": "Le pouce est glissé sous l'index, le majeur et l'annulaire, repliés par-dessus.",
    "N": "Le pouce est glissé sous l'index et le majeur, repliés par-dessus.",
    "O": "Tous les doigts s'arrondissent et touchent le pouce pour former un O.",
    "P": "Comme le K, mais la main est tournée vers le bas : l'index pointe vers l'avant, le majeur vers le bas.",
    "Q": "Comme le G, mais tourné vers le bas : le pouce et l'index pointent vers le sol.",
    "R": "L'index et le majeur sont levés et croisés.",
    "S": "Poing fermé, le pouce replié devant les doigts.",
    "T": "Poing fermé, le pouce glissé entre l'index et le majeur.",
    "U": "L'index et le majeur sont levés et serrés l'un contre l'autre.",
    "V": "L'index et le majeur sont levés et écartés.",
    "W": "L'index, le majeur et l'annulaire sont levés et écartés ; le pouce tient l'auriculaire.",
    "X": "Poing fermé, l'index replié en crochet.",
    "Y": "Le pouce et l'auriculaire sont tendus, les autres doigts repliés.",
    "Z": "L'index tendu trace un Z dans l'air.",
}

# ---------------------------------------------------------------------------
# Thèmes
# ---------------------------------------------------------------------------
THEMES = [
    {"id": "saluer", "titre": "Saluer et se présenter", "icone": "main", "couleur": "#1f6f64", "niveau": 1},
    {"id": "personnes", "titre": "Moi, toi, nous", "icone": "famille", "couleur": "#3a6ea5", "niveau": 1},
    {"id": "questions", "titre": "Poser des questions", "icone": "question", "couleur": "#7a5aa6", "niveau": 1},
    {"id": "emotions", "titre": "Émotions et états", "icone": "sourire", "couleur": "#b5543c", "niveau": 2},
    {"id": "couleurs", "titre": "Les couleurs", "icone": "palette", "couleur": "#a8761d", "niveau": 2},
    {"id": "actions", "titre": "Verbes du quotidien", "icone": "eclair", "couleur": "#2f7a4f", "niveau": 2},
    {"id": "decrire", "titre": "Décrire et comparer", "icone": "bulle", "couleur": "#93566b", "niveau": 3},
]

# ---------------------------------------------------------------------------
# Signes. Chaque entrée :
#   id, en (mot anglais), fr (traduction principale), autres (autres traductions acceptées),
#   theme, wikt (titre de l'entrée du Wiktionnaire anglais), photos [(fichier, largeur, (auteur, licence))],
#   mains (1 ou 2), maniere (expression du visage / attitude, si le Wiktionnaire l'indique),
#   etapes (déroulé), origine (si le Wiktionnaire la donne), note.
# Vocabulaire : « main dominante » = la main droite pour une personne droitière.
# ---------------------------------------------------------------------------
S = []
def signe(**k):
    S.append(k)

# --- Saluer et se présenter ---
signe(id="hello", en="hello", fr="bonjour", autres=["salut", "coucou"], theme="saluer",
      wikt="B@Sfhead-PalmForward B@FromSfhead-PalmForward", mains=1, maniere="avec un sourire",
      photos=[("ASL FlatB@InsideNeckhigh-PalmForward.jpg", 223, RODA3), ("ASL FlatB@SideNeckhigh-PalmForward.jpg", 274, RODA3)],
      etapes=["Main plate (en B), paume vers l'avant, contre le côté du front.",
              "Tenir un court instant, puis éloigner la main vers l'extérieur, en avançant légèrement la tête.",
              "Tenir brièvement la main dans cette position finale."],
      origine="Vient d'un salut militaire décontracté, un geste qui accompagne souvent « bonjour » dans beaucoup de cultures.",
      note="La main peut aussi être plus basse ou plus ouverte (pouce écarté, doigts écartés) selon le degré de familiarité.")
signe(id="thank-you", en="thank you", fr="merci", autres=["remercier"], theme="saluer",
      wikt="OpenB@Chin-PalmBack OpenB@FromChin-PalmUp", mains=1,
      photos=[("ASL OpenB@Chin-PalmBack.jpg", 374, RODA3), ("ASL OpenB@FromChin-PalmUp.jpg", 382, RODA3)],
      etapes=["Main plate, pouce écarté, le bout des doigts contre le menton, paume vers soi.",
              "Avancer la main vers l'avant et vers le bas : elle finit paume vers le haut.",
              "La main finit tendue vers la personne que l'on remercie."],
      origine="Peut-être un composé de GOOD (bon) et d'un pronom de politesse.")
signe(id="welcome", en="welcome", fr="bienvenue", autres=["accueillir", "inviter", "accepter"], theme="saluer",
      wikt="FlatB@FromTrunk-PalmUp FlatB@Trunk-PalmUp", mains=1,
      photos=[("ASL FlatB@FromTrunk-PalmUp.jpg", 296, RODA3), ("ASL FlatB@Trunk-PalmUp.jpg", 301, RODA3)],
      etapes=["Main plate, paume vers le haut, un peu en avant du ventre.",
              "Ramener la main à l'horizontale vers le ventre, comme pour inviter quelqu'un à entrer."])
signe(id="name", en="name", fr="nom", autres=["prénom", "s'appeler"], theme="saluer",
      wikt="H@RadialFinger-H@CenterChesthigh Contact Contact", mains=2,
      photos=[("ASL H@NearRadialFinger-H@CenterChesthigh.jpg", 395, RODA3), ("ASL H@RadialFinger-H@CenterChesthigh.jpg", 391, RODA3)],
      etapes=["Les deux mains en H (index et majeur tendus et serrés) devant la poitrine, en croix.",
              "La main dominante tape deux fois, par le côté du majeur, sur l'index et le majeur de l'autre main.",
              "Tenir les deux mains un court instant."])
signe(id="introduce", en="introduce", fr="présenter (quelqu'un)", autres=["présenter"], theme="saluer",
      wikt="BentB@FromTipFinger-BackFingerDown-BentB@InsideTrunkhigh-BackFingerDown BentB@TipFinger-BackFingerDown-BentB@CenterTrunkhigh-BackFingerDown", mains=2,
      photos=[("ASL BentB@FromTipFinger-BackFingerDown-BentB@InsideTrunkhigh-BackFingerDown.jpg", 540, RODA3),
              ("ASL BentB@TipFinger-BackFingerDown-BentB@CenterTrunkhigh-BackFingerDown.jpg", 527, RODA3)],
      etapes=["Les deux mains plates, doigts pliés à angle droit, paumes vers le haut, écartées devant le ventre.",
              "Rapprocher les mains l'une de l'autre jusqu'à ce que le bout des doigts se rejoigne, comme pour mettre deux personnes en contact."])
signe(id="nice", en="nice", fr="agréable", autres=["gentil", "sympa", "propre"], theme="saluer",
      wikt="OpenB@BasePalm-PalmDown-OpenB@CenterChesthigh-PalmUp OpenB@Finger-PalmDown-OpenB@CenterChesthigh-PalmUp", mains=2,
      photos=[("ASL OpenB@BasePalm-PalmDown-OpenB@CenterChesthigh-PalmUp.jpg", 442, RODA3),
              ("ASL OpenB@Finger-PalmDown-OpenB@CenterChesthigh-PalmUp.jpg", 609, RODA3)],
      etapes=["Main non dominante plate, paume vers le haut, devant la poitrine.",
              "Poser la main dominante, paume vers le bas, à la base de l'autre paume.",
              "La faire glisser jusqu'au bout des doigts, comme pour essuyer."],
      note="Le même signe veut aussi dire « propre ». Avec NICE, on dit souvent NICE MEET-YOU (« enchanté »).")
signe(id="yes", en="yes", fr="oui", autres=[], theme="saluer",
      wikt="S@Side Nod", mains=1, maniere="souvent en hochant la tête pour dire oui",
      photos=[("ASL S@Side-PalmForward.jpg", 394, RODA3), ("ASL S@Side-PalmDown.jpg", 417, RODA3)],
      etapes=["Poing fermé (en S), paume vers l'avant, sur le côté.",
              "Plier le poignet vers le bas au moins une fois, comme une tête qui acquiesce."],
      origine="Imite un hochement de tête.")
signe(id="no", en="no", fr="non", autres=[], theme="saluer",
      wikt="H^o@Side-PalmForward Flatten", mains=1, maniere="en général en secouant la tête",
      photos=[("ASL Bent3@Side-PalmForward.jpg", 471, RODA3), ("ASL FlatO@Side-PalmForward.jpg", 459, RODA3)],
      etapes=["Sur le côté, paume vers l'avant : l'index et le majeur tendus côte à côte, le pouce écarté.",
              "Refermer le pouce sur l'index et le majeur, une ou plusieurs fois, comme un bec qui claque."],
      origine="Version figée de l'épellation N-O.")
signe(id="i-love-you", en="I love you", fr="je t'aime", autres=["je vous aime"], theme="saluer",
      wikt="ILY@Side-PalmForward", mains=1, maniere="avec un sourire affectueux",
      photos=[("ASL ILY@Side-PalmForward.jpg", 1633, RODA4)],
      etapes=["Pouce, index et auriculaire tendus, majeur et annulaire repliés, paume vers l'avant, sur le côté.",
              "Tenir la main un court instant."],
      origine="Mélange des lettres I, L et Y, initiales de « I love you ».",
      note="C'est aussi un symbole de fierté sourde, connu dans le monde entier (🤟).")

# --- Moi, toi, nous ---
signe(id="me", en="I / me", fr="je, moi", autres=["je", "moi", "me"], theme="personnes",
      wikt="1^o-f@Sternum-FingerBack", mains=1,
      photos=[("ASL 1@Sternum-FingerBack.jpg", 316, RODA3)],
      etapes=["L'index pointe vers sa propre poitrine (le sternum).", "Tenir la main un court instant."],
      origine="En ASL, on désigne quelqu'un en le pointant du doigt.")
signe(id="you", en="you", fr="tu, toi", autres=["tu", "toi", "vous", "il", "elle", "lui"], theme="personnes",
      wikt="1@InsideChesthigh-RadialUp", mains=1, maniere="souvent en regardant la personne désignée",
      photos=[("ASL 1@InsideChesthigh-FingerForward.jpg", 400, RODA3)],
      etapes=["L'index pointe vers la personne dont on parle, à hauteur de poitrine.", "Tenir la main un court instant."],
      note="Le même geste sert pour « il », « elle », « ça » : on pointe la personne, ou l'endroit de l'espace où on l'a placée.")
signe(id="us", en="we / us", fr="nous", autres=["on"], theme="personnes",
      wikt="1^o-f@IpsiChest-FingerBack RoundHoriz 1^o-f@ContraChest-FingerBack", mains=1,
      photos=[("ASL 1@IpsiChest-FingerBack.jpg", 377, RODA3), ("ASL 1@ContraChest-FingerBack.jpg", 375, RODA3)],
      etapes=["L'index touche la poitrine, du côté de la main dominante.",
              "Le faire passer en arc de cercle vers l'avant, puis vers l'autre côté de la poitrine.",
              "Tenir la main un court instant."])
signe(id="my", en="my / mine", fr="mon, ma, mes", autres=["mon", "ma", "mes", "le mien", "à moi"], theme="personnes",
      wikt="FlatB@Chest-PalmBack", mains=1,
      photos=[("ASL FlatB@Chest-PalmBack.jpg", 470, RODA3)],
      etapes=["Main plate posée sur la poitrine, paume contre soi."],
      origine="Tous les possessifs de l'ASL utilisent cette main plate : on la dirige vers le possesseur.")
signe(id="our", en="our", fr="notre, nos", autres=["notre", "nos", "le nôtre"], theme="personnes",
      wikt="FlatB@IpsiChest-FingerUpPalmAcross RoundHoriz FlatB@ContraChest-FingerUpPalmAside", mains=1,
      photos=[("ASL FlatB@IpsiChest-FingerUpPalmAcross.jpg", 427, RODA3), ("ASL FlatB@ContraChest-FingerUpPalmAside.jpg", 386, RODA3)],
      etapes=["Main plate, doigts vers le haut, le bord du pouce contre la poitrine du côté de la main dominante.",
              "Faire passer la main en arc de cercle vers l'autre côté en la retournant.",
              "Elle finit le bord de l'auriculaire contre la poitrine, de l'autre côté."])
signe(id="there", en="there", fr="là-bas", autres=["là"], theme="personnes",
      wikt="1@Side-PalmDown", mains=1,
      photos=[("ASL 1@Side-PalmDown.jpg", 564, RODA3)],
      etapes=["L'index pointe vers l'endroit désigné, sur le côté, paume vers le bas.", "Tenir la main un court instant."],
      note="Si le bord du pouce est tourné vers le haut, le même geste se confond avec YOU / HE / SHE (pointer une personne).")

# --- Poser des questions ---
QUESTION = "Pour une question ouverte (qui, quoi, où…), on fronce les sourcils et on penche souvent la tête en avant."
signe(id="what", en="what", fr="quoi", autres=["que", "qu'est-ce que", "quel", "quelle"], theme="questions",
      wikt="Claw5@SideTrunkhigh-PalmUp-Claw5@SideTrunkhigh-PalmUp Sidetoside-Sidetoside", mains=2,
      maniere="l'air interrogatif, en général les sourcils froncés",
      photos=[("ASL Claw5@SideTrunkhigh-PalmUp-Claw2@SideTrunkhigh-PalmUp Sidetoside-Sidetoside 1.jpg", 586, RODA3),
              ("ASL Claw5@SideTrunkhigh-PalmUp-Claw2@SideTrunkhigh-PalmUp Sidetoside-Sidetoside 2.jpg", 501, RODA3)],
      etapes=["Les deux mains ouvertes, doigts légèrement pliés, paumes vers le haut, de chaque côté du ventre.",
              "Bouger les mains de gauche à droite plusieurs fois."], note=QUESTION)
signe(id="where", en="where", fr="où", autres=[], theme="questions",
      wikt="1@Side-PalmForward SmallSidetoside", mains=1, maniere="les sourcils froncés (question)",
      photos=[("ASL 1@Side-PalmForward.jpg", 441, RODA3), ("ASL 1@Side-PalmForward SmallSidetoside.jpg", 447, RODA3)],
      etapes=["Index levé, paume vers l'avant, sur le côté.",
              "Agiter l'index de gauche à droite par petits mouvements, en pivotant au poignet."], note=QUESTION)
signe(id="who", en="who", fr="qui", autres=[], theme="questions",
      wikt="L@Chin-ThumbBack Squeeze", mains=1, maniere="les sourcils froncés (question)",
      photos=[("ASL L@Chin-ThumbBack.jpg", 352, RODA3), ("ASL L@Chin-ThumbBack Squeeze.jpg", 354, RODA3)],
      etapes=["Main en L, le bout du pouce posé sur le menton.",
              "Plier et déplier l'index plusieurs fois."], note=QUESTION)
signe(id="why", en="why", fr="pourquoi", autres=["parce que"], theme="questions",
      wikt="OpenB@Sfhead Y@FromSfhead", mains=1, maniere="les sourcils froncés (question)",
      photos=[("ASL Y@Sfhead.jpg", 427, RODA3), ("ASL Y@FromSfhead.jpg", 423, RODA3)],
      etapes=["Main plate, pouce écarté, contre le côté du front.",
              "Éloigner la main de la tête en repliant l'index, le majeur et l'annulaire : elle finit en Y."],
      note="Avec les sourcils levés, dans une question « rhétorique », le même signe veut dire « parce que ».")
signe(id="how", en="how", fr="comment", autres=[], theme="questions",
      wikt="BentB@BackFinger-PalmBack-BentB@CenterChesthigh-PalmBack BentB@Ulnar-PalmUp-BentB@CenterChesthigh-PalmUp", mains=2,
      maniere="les sourcils froncés (question)",
      photos=[("ASL BentB@BackFinger-PalmBack-BentB@CenterChesthigh-PalmBack.jpg", 526, RODA3),
              ("ASL BentB@Ulnar-PalmUp-BentB@CenterChesthigh-PalmUp.jpg", 496, RODA3)],
      etapes=["Les deux mains, doigts pliés à angle droit, dos des doigts l'un contre l'autre, paumes vers soi.",
              "Faire rouler les mains vers l'avant : le bout des doigts monte et les pouces s'écartent.",
              "Les mains finissent paumes vers le haut, un peu relâchées."], note=QUESTION)
signe(id="how-many", en="how many", fr="combien", autres=["beaucoup"], theme="questions",
      wikt="S@InsideChesthigh-PalmUp-S@InsideChesthigh-PalmUp 5@InsideChesthigh-PalmUp-5@InsideChesthigh-PalmUp", mains=2,
      maniere="les sourcils froncés quand c'est une question",
      photos=[("ASL FlatO@InsideChesthigh-PalmUp-FlatO@InsideChesthigh-PalmUp.jpg", 356, RODA3),
              ("ASL Claw5@InsideChesthigh-PalmUp-Claw5@InsideChesthigh-PalmUp.jpg", 372, RODA3)],
      etapes=["Les deux poings fermés, paumes vers le haut, devant la poitrine.",
              "Ouvrir d'un coup les doigts et le pouce en montant ou en avançant un peu les mains."],
      note="Sans expression de question, le même signe veut dire « beaucoup ».")

# --- Émotions et états ---
signe(id="happy", en="happy", fr="heureux", autres=["heureuse", "content", "contente", "joyeux"], theme="emotions",
      wikt="OpenB@Chest-PalmBack-OpenB@Chest-PalmBack Upanddown-Upanddown OpenB@SideNeckhigh-PalmBack-OpenB@SideNeckhigh-PalmBack", mains=2,
      maniere="avec un sourire",
      photos=[("ASL OpenB@IpsiChest-PalmBack-OpenB@IpsiChest-PalmBack.jpg", 430, RODA3),
              ("ASL OpenB@NearChest-PalmBack-OpenB@NearChest-PalmBack.jpg", 426, RODA3)],
      etapes=["Les deux mains plates, pouces écartés, paumes contre la poitrine.",
              "Les brosser vers le haut et les décoller de la poitrine, puis revenir, plusieurs fois."])
signe(id="sad", en="sad", fr="triste", autres=["tristesse", "déprimé"], theme="emotions",
      wikt="5@NearInsideNosehigh-PalmBack-5@NearInsideNosehigh-PalmBack 5@NearInsideNeckhigh-PalmBack-5@NearInsideNeckhigh-PalmBack", mains=2,
      maniere="avec un visage triste",
      photos=[("ASL 5@NearInsideNosehigh-PalmBack.jpg", 350, RODA3),
              ("ASL 5@NearInsideNeckhigh-PalmBack-5@NearInsideNeckhigh-PalmBack.jpg", 279, RODA3)],
      etapes=["Les deux mains ouvertes, doigts écartés, paumes vers soi, devant le visage.",
              "Descendre les deux mains jusqu'au niveau du cou.",
              "Tenir un court instant."],
      note="Plus on descend lentement et plus on tient la fin, plus la tristesse est forte ; le visage nuance le sens.")
signe(id="angry", en="angry", fr="en colère", autres=["fâché", "fâchée", "colère"], theme="emotions",
      wikt="Claw5@NearNose-PalmBack", mains=1, maniere="les sourcils froncés, l'air en colère",
      photos=[("ASL Claw5@NearNose-PalmBack.jpg", 269, RODA3)],
      etapes=["Main ouverte en griffe, paume vers soi, devant le visage.",
              "Crisper les doigts en une griffe serrée et tenir un instant."])
signe(id="tired", en="tired", fr="fatigué", autres=["fatiguée", "avoir sommeil"], theme="emotions",
      wikt="BentB@IpsiChest-PalmBack-BentB@IpsiChest-PalmBack BentB@IpsiChest-PalmUp-BentB@IpsiChest-PalmUp", mains=2,
      maniere="la tête qui tombe en avant avec les mains",
      photos=[("ASL BentB@IpsiChest-PalmBack-BentB@IpsiChest-PalmBack.jpg", 357, RODA3),
              ("ASL BentB@IpsiChest-PalmUp-BentB@IpsiChest-PalmUp.jpg", 337, RODA3)],
      etapes=["Les deux mains, doigts pliés à angle droit, le bout des doigts contre la poitrine.",
              "Faire rouler les mains vers le bas le long de la poitrine : elles finissent paumes vers le haut, comme si on s'affaissait."])
signe(id="nervous", en="nervous", fr="nerveux", autres=["nerveuse", "stressé", "stressée"], theme="emotions",
      wikt="1@InsideTrunkhigh-FingerDown-1@InsideTrunkhigh-FingerDown SmallSidetoside", mains=2,
      photos=[("ASL 1@InsideTrunkhigh-FingerDown-1@InsideTrunkhigh-FingerDown.jpg", 382, RODA3),
              ("ASL 1@InsideTrunkhigh-FingerDown-1@InsideTrunkhigh-FingerDown SmallSidetoside.jpg", 402, RODA3)],
      etapes=["Les deux index pointent vers le bas devant le ventre.",
              "Faire trembler l'index de la main dominante par petits mouvements de gauche à droite."],
      origine="Représente les deux jambes d'une personne debout, dont l'une tremble de nervosité.")
signe(id="fine", en="fine", fr="bien (ça va)", autres=["bien", "ça va", "très bien", "poli", "élégant"], theme="emotions",
      wikt="5@Sternum-FingerUp Contact", mains=1,
      photos=[("ASL 5@Sternum-FingerUp Contact.jpg", 2068, RODA4)],
      etapes=["Main ouverte, doigts écartés vers le haut.",
              "Toucher le sternum avec le bout du pouce, une ou plusieurs fois."],
      origine="Selon la tradition, ce signe imite le jabot d'une chemise de gentleman.")
signe(id="cool", en="cool", fr="super", autres=["cool", "génial", "à la mode"], theme="emotions",
      wikt="5@Chest-ThumbBack Wiggle", mains=1,
      photos=[("ASL 5@Chest Wiggle 1.jpg", 243, RODA3), ("ASL 5@Chest Wiggle 2.jpg", 243, RODA3)],
      etapes=["Main ouverte, doigts écartés, le pouce contre la poitrine.",
              "Faire bouger les doigts."],
      origine="Semble être une variante du signe FINE (bien).", note="Familier.")
signe(id="good", en="good", fr="bon", autres=["bien", "bonne"], theme="emotions",
      wikt="OpenB@Chin-PalmBack-OpenB@CenterChesthigh-PalmUp OpenB@Palm-PalmUp-OpenB@CenterChesthigh-PalmUp", mains=2,
      photos=[("ASL OpenB@Chin-PalmBack-OpenB@CenterChesthigh-PalmUp.jpg", 233, RODA3),
              ("ASL OpenB@Palm-PalmUp-OpenB@CenterChesthigh-PalmUp.jpg", 230, RODA3)],
      etapes=["Main dominante plate, le bout des doigts contre le menton ; l'autre main plate, paume vers le haut, devant la poitrine.",
              "Tenir un court instant, puis descendre la main dominante pour la poser, paume vers le haut, sur l'autre paume."])
signe(id="bad", en="bad", fr="mauvais", autres=["mal", "mauvaise"], theme="emotions",
      wikt="OpenB@Chin-PalmBack OpenB@FromChin-PalmDown", mains=1,
      photos=[("ASL OpenB@Chin-PalmBack BAD.jpg", 220, RODA3), ("ASL OpenB@FromChin-PalmDown.jpg", 261, RODA3)],
      etapes=["Main plate, le bout des doigts contre le menton, paume vers soi.",
              "Faire pivoter la main vers l'avant en l'éloignant vers le bas et le côté : elle finit paume vers le bas."],
      origine="Forme négative du signe GOOD : la main se retourne vers le bas.")
signe(id="fall-in-love", en="fall in love", fr="tomber amoureux", autres=["tomber amoureuse"], theme="emotions",
      wikt="1@Mouth-OpenB@CenterTrunkhigh-PalmUp RoundMidline 1@BasePalm-OpenB@CenterTrunkhigh-PalmUp RoundMidline 1@TipPalm-OpenB@CenterTrunkhigh-PalmUp", mains=2,
      photos=[("ASL 1@Mouth-OpenB@CenterTrunkhigh-PalmUp.jpg", 1470, RODA4),
              ("ASL 1@BasePalm-OpenB@CenterTrunkhigh-PalmUp.jpg", 1625, RODA4),
              ("ASL 1@TipPalm-OpenB@CenterTrunkhigh-PalmUp.jpg", 1830, RODA4)],
      etapes=["L'index de la main dominante, pointé vers le haut, devant la bouche ; l'autre main plate, paume vers le haut, devant le ventre.",
              "Descendre l'index en arc de cercle jusqu'à la base de l'autre paume.",
              "Le faire rebondir vers le haut, vers l'avant, puis le reposer au bout des doigts de l'autre main (on peut rebondir plusieurs fois)."])

# --- Couleurs ---
signe(id="color", en="color", fr="couleur", autres=[], theme="couleurs",
      wikt="5@Chin-PalmBack Wiggle", mains=1,
      photos=[("ASL 5@Chin-PalmBack.jpg", 254, RODA3), ("ASL 5@Chin-PalmBack Wiggle.jpg", 265, RODA3)],
      etapes=["Main ouverte, doigts écartés, le bout des doigts près du menton, paume vers soi.",
              "Faire bouger les doigts."])
signe(id="red", en="red", fr="rouge", autres=[], theme="couleurs",
      wikt="1@Chin-PalmBack X@NearChin-PalmBack", mains=1,
      photos=[("ASL 1@Chin-PalmBack.jpg", 223, RODA3), ("ASL X@FromChin-PalmBack.jpg", 228, RODA3)],
      etapes=["Index tendu contre le menton (sous la lèvre), paume vers soi.",
              "Descendre la main en repliant l'index en crochet."],
      origine="Indique la couleur des lèvres.")
signe(id="white", en="white", fr="blanc", autres=["blanche"], theme="couleurs",
      wikt="5@Chest-PalmBack FlatO@NearChest-PalmBack", mains=1,
      photos=[("ASL 5@Chest-PalmBack.jpg", 297, RODA3), ("ASL FlatO@NearChest-PalmBack.jpg", 289, RODA3)],
      etapes=["Main ouverte, doigts écartés, posée sur la poitrine.",
              "L'éloigner vers l'avant en réunissant le bout des doigts sur le pouce."])
signe(id="brown", en="brown", fr="marron", autres=["brun", "brune"], theme="couleurs",
      wikt="B@Cheek-PalmForward B@Jaw-PalmForward", mains=1,
      photos=[("ASL B@Cheek-PalmForward.jpg", 242, RODA3), ("ASL B@Jaw-PalmForward.jpg", 238, RODA3)],
      etapes=["Main en B contre la joue, paume vers l'avant.",
              "La faire glisser vers le bas le long du visage jusqu'à la mâchoire."],
      origine="Utilise la lettre B, initiale de « brown ».")
signe(id="yellow", en="yellow", fr="jaune", autres=[], theme="couleurs",
      wikt="Y@Side Twist", mains=1,
      photos=[("ASL Y@Side.jpg", 259, RODA3), ("ASL Y@Side Twist.jpg", 259, RODA3)],
      etapes=["Main en Y (pouce et auriculaire tendus) sur le côté.",
              "Tourner le poignet d'un côté puis de l'autre, plusieurs fois."],
      origine="Lettre Y de « yellow », avec le même mouvement que d'autres couleurs (G pour green, B pour blue).")
signe(id="orange", en="orange", fr="orange", autres=[], theme="couleurs",
      wikt="C@NearChin Squeeze", mains=1,
      photos=[("ASL C@NearChin.jpg", 199, RODA3), ("ASL S@NearChin.jpg", 201, RODA3)],
      etapes=["Main en C devant le menton.",
              "Fermer la main en poing plusieurs fois, comme pour presser."],
      origine="Imite le geste de presser une orange. Le signe veut dire la couleur comme le fruit.")
signe(id="rainbow", en="rainbow", fr="arc-en-ciel", autres=[], theme="couleurs",
      wikt="4@NearTipFinger-PalmBackFingerDown-4@SideTrunkhigh-PalmBackFingerUp RoundVert 4@SideTrunkhigh-PalmBackFingerUp-4@SideTrunkhigh-PalmBackFingerUp", mains=2,
      photos=[("ASL 4@NearTipFinger-PalmBackFingerDown-4@SideTrunkhigh-PalmBackFingerUp RoundVert 4@SideTrunkhigh-PalmBackFingerUp-4@SideTrunkhigh-PalmBackFingerUp 1.jpg", 1810, RODA4),
              ("ASL 4@NearTipFinger-PalmBackFingerDown-4@SideTrunkhigh-PalmBackFingerUp RoundVert 4@SideTrunkhigh-PalmBackFingerUp-4@SideTrunkhigh-PalmBackFingerUp 3.jpg", 1955, RODA4)],
      etapes=["Les deux mains en 4 (quatre doigts écartés, pouce replié), paumes vers soi.",
              "La main dominante part du bout des doigts de l'autre main et décrit un grand arc vers le haut, puis vers l'autre côté.",
              "Tenir les deux mains un court instant."],
      origine="Dessine l'arc-en-ciel ; les quatre doigts évoquent ses bandes de couleur.")

# --- Verbes du quotidien ---
signe(id="want", en="want", fr="vouloir", autres=["avoir envie"], theme="actions",
      wikt="Claw5@InsideChesthigh-PalmUp-Claw5@InsideChesthigh-PalmUp Claw5@NearInsideChesthigh-PalmUp-Claw5@NearInsideChesthigh-PalmUp", mains=2,
      photos=[("ASL Claw5@InsideChesthigh-PalmUp-Claw5@InsideChesthigh-PalmUp WANT 1.jpg", 527, RODA3),
              ("ASL Claw5@NearInsideChesthigh-PalmUp-Claw5@NearInsideChesthigh-PalmUp WANT 2.jpg", 483, RODA3)],
      etapes=["Les deux mains ouvertes, doigts légèrement pliés, paumes vers le haut, devant la poitrine.",
              "Les tirer de quelques centimètres vers soi en pliant un peu plus les doigts."])
signe(id="like", en="like", fr="aimer bien", autres=["aimer", "apprécier"], theme="actions",
      wikt="Open8@NearChest-PalmBack 8@FromChest-PalmBack", mains=1,
      photos=[("ASL Open8@NearChest-PalmBack.jpg", 349, RODA3), ("ASL 8@FromChest-PalmBack.jpg", 333, RODA3)],
      etapes=["Main ouverte, majeur plié vers l'avant, près de la poitrine.",
              "Éloigner la main de la poitrine en refermant le pouce et le majeur l'un contre l'autre."])
signe(id="dislike", en="don't like", fr="ne pas aimer", autres=["détester"], theme="actions",
      wikt="Open8@NearChest-PalmBack 8@NearChest-PalmBack Claw5@FromChest-PalmDown", mains=1,
      maniere="en secouant la tête ou avec une mine de dégoût",
      photos=[("ASL Open8@NearChest-PalmBack DISLIKE 1.jpg", 481, RODA3), ("ASL 8@FromChest-PalmBack DISLIKE 2.jpg", 499, RODA3),
              ("ASL Claw5@FromChest-PalmDown DISLIKE 3.jpg", 489, RODA3)],
      etapes=["Commencer comme LIKE : main ouverte, majeur plié, près de la poitrine.",
              "Avancer la main en refermant le pouce et le majeur.",
              "Retourner la main vers le bas en relâchant le majeur, comme pour jeter."],
      origine="Négation intégrée au signe LIKE : la main se retourne et « jette ».")
signe(id="understand", en="understand", fr="comprendre", autres=[], theme="actions",
      wikt="SmallO@NearSfhead-PalmBack Release", mains=1,
      photos=[("ASL SmallO@NearSfhead-PalmBack.jpg", 399, RODA3), ("ASL 1@NearSfhead-PalmBack.jpg", 396, RODA3)],
      etapes=["Près du côté du front, l'index replié est retenu par le pouce, paume vers soi.",
              "Libérer l'index d'un coup : il se tend vers le haut.",
              "On peut refaire le mouvement une deuxième fois."],
      note="Le Wiktionnaire donne aussi « ne pas comprendre » pour ce signe : en ASL, la négation se marque souvent en secouant la tête pendant le signe.")
signe(id="dont-know", en="don't know", fr="ne pas savoir", autres=["je ne sais pas"], theme="actions",
      wikt="BentB@Sfhead BentB@FromSfhead-PalmAside", mains=1, maniere="on peut secouer la tête",
      photos=[("ASL BentB@Sfhead BentB@FromSfhead-PalmAside 1.jpg", 486, RODA3), ("ASL BentB@Sfhead BentB@FromSfhead-PalmAside 2.jpg", 530, RODA3)],
      etapes=["Main plate, doigts pliés, le bout des doigts contre le côté du front (le signe KNOW, savoir).",
              "Tourner la main en l'éloignant de la tête, comme pour jeter quelque chose : la paume finit vers l'extérieur."],
      origine="Négation intégrée au signe KNOW (savoir).")
signe(id="remember", en="remember", fr="se souvenir", autres=["se rappeler", "retenir"], theme="actions",
      wikt="OpenA@Sfhead OpenA@BackThumb-ThumbAcross-OpenA@CenterChesthigh-ThumbAcross", mains=2,
      photos=[("ASL OpenA@Sfhead.jpg", 375, RODA3), ("ASL OpenA@BackThumb-ThumbAcross-OpenA@CenterChesthigh-ThumbAcross.jpg", 303, RODA3)],
      etapes=["Poing fermé, pouce tendu, le pouce contre le côté du front.",
              "Descendre la main jusqu'à poser son pouce sur le pouce de l'autre main, tenue de la même façon devant la poitrine."])
signe(id="food", en="food / eat", fr="manger", autres=["nourriture", "repas"], theme="actions",
      wikt="FlatO@Mouth-PalmBack", mains=1,
      photos=[("ASL FlatO@Mouth-PalmBack.jpg", 239, RODA3)],
      etapes=["Le bout des doigts réunis sur le pouce, contre la bouche.",
              "On peut taper plusieurs fois les doigts contre la bouche, puis tenir un instant."],
      origine="Montre la nourriture que l'on porte à la bouche.")
signe(id="drink", en="drink", fr="boire", autres=["boisson"], theme="actions",
      wikt="C@NearMouth-TipForward C@NearMouth-TipUp", mains=1,
      photos=[("ASL C@NearMouth-TipForward.jpg", 273, RODA3), ("ASL C@NearMouth-TipUp.jpg", 289, RODA3)],
      etapes=["Main en C près de la bouche, comme si elle tenait un verre.",
              "Basculer la main vers le haut, comme pour boire."],
      origine="Imite le geste de boire dans un verre.")
signe(id="go", en="go", fr="aller", autres=["partir", "venir"], theme="actions",
      wikt="1@NearHand-FingerUp-1@InsideChesthigh-FingerUp 1@NearHand-FingerForward-1@DistalInsideChesthigh-FingerForward", mains=2,
      photos=[("ASL 1@NearHand-FingerUp-1@InsideChesthigh-FingerUp.jpg", 293, RODA3), ("ASL 1@NearHand-FingerAside-1@CenterChesthigh-FingerAcross.jpg", 400, RODA3)],
      etapes=["Les deux index levés devant la poitrine, l'un près de l'autre.",
              "Les basculer ensemble vers l'avant : ils finissent pointés dans la direction où l'on va."],
      note="Le même signe fait vers soi veut dire « venir ».")
signe(id="sit", en="sit", fr="s'asseoir", autres=["assis", "être assis"], theme="actions",
      wikt="H@BackFinger-FingerAcrossPalmDown-H@CenterChesthigh-PalmDown", mains=2,
      photos=[("ASL H@BackFinger-FingerAcrossPalmDown-H@CenterChesthigh-PalmDown.jpg", 249, RODA3)],
      etapes=["Les deux mains en H (index et majeur serrés), paumes vers le bas.",
              "Poser les doigts de la main dominante en travers sur ceux de l'autre main et tenir un instant."],
      origine="Les doigts de la main du dessous représentent le siège ; ceux du dessus, les jambes repliées.")
signe(id="stand", en="stand", fr="être debout", autres=["se lever", "debout"], theme="actions",
      wikt="V@Palm-FingerDown-OpenB@CenterTrunkhigh-PalmUp", mains=2,
      photos=[("ASL V@Palm-FingerDown-OpenB@CenterTrunkhigh-PalmUp.jpg", 233, RODA3)],
      etapes=["L'autre main plate, paume vers le haut, devant le ventre.",
              "Main dominante en V, doigts vers le bas, debout sur la paume. Tenir un instant."],
      origine="Les deux doigts sont deux jambes debout sur le sol.")
signe(id="jump", en="jump", fr="sauter", autres=[], theme="actions",
      wikt="V@Palm-FingerDown-OpenB@CenterTrunkhigh-PalmUp BentV@NearPalm-FingerDown-OpenB@CenterTrunkhigh-PalmUp", mains=2,
      photos=[("ASL V@Palm-FingerDown-OpenB@CenterTrunkhigh-PalmUp JUMP 1.jpg", 213, RODA3),
              ("ASL BentV@NearPalm-FingerDown-OpenB@CenterTrunkhigh-PalmUp JUMP 2.jpg", 220, RODA3)],
      etapes=["Comme STAND : main en V debout sur la paume de l'autre main.",
              "Remonter la main de quelques centimètres en pliant l'index et le majeur."],
      origine="Une personne (deux jambes) qui saute depuis le sol.")
signe(id="dance", en="dance", fr="danser", autres=["danse"], theme="actions",
      wikt="V@NearPalm-FingerDown-OpenB@CenterTrunkhigh-PalmUp Sidetoside", mains=2,
      photos=[("ASL V@NearPalm-FingerDown-OpenB@CenterTrunkhigh-PalmUp Sidetoside DANCE 1.jpg", 234, RODA3),
              ("ASL V@NearPalm-FingerDown-OpenB@CenterTrunkhigh-PalmUp Sidetoside DANCE 2.jpg", 245, RODA3)],
      etapes=["Main dominante en V, doigts vers le bas, juste au-dessus de la paume de l'autre main.",
              "Balancer le bout des doigts de gauche à droite plusieurs fois, en tournant l'avant-bras."],
      origine="Deux jambes qui dansent sur une piste.")
signe(id="move", en="move", fr="déplacer", autres=["déménager", "bouger"], theme="actions",
      wikt="FlatO@CenterChesthigh-PalmDown-FlatO@SideChesthigh-PalmDown FlatO@SideChesthigh-PalmDown-FlatO@CenterChesthigh-PalmDown", mains=2,
      photos=[("ASL FlatO@SideChesthigh-PalmDown-FlatO@CenterChesthigh-PalmDown.jpg", 441, RODA3),
              ("ASL FlatO@CenterChesthigh-PalmDown-FlatO@SideChesthigh-PalmDown FlatO@SideChesthigh-PalmDown-FlatO@CenterChesthigh-PalmDown.jpg", 385, RODA3)],
      etapes=["Les deux mains, bout des doigts réunis sur le pouce, paumes vers le bas, devant la poitrine.",
              "Déplacer les deux mains ensemble, parallèlement, d'un endroit à un autre."],
      note="Signe directionnel : il part de l'endroit d'origine et finit à la destination.")
signe(id="write-down", en="write down", fr="noter", autres=["écrire", "prendre en note"], theme="actions",
      wikt="FlatO@Palm-PalmDown-OpenB@CenterChesthigh-PalmUp OpenB@Palm-PalmDown-OpenB@CenterChesthigh-PalmUp", mains=2,
      photos=[("ASL FlatO@Palm-PalmDown-OpenB@CenterChesthigh-PalmUp.jpg", 277, RODA3),
              ("ASL OpenB@Palm-PalmDown-OpenB@CenterChesthigh-PalmUp.jpg", 284, RODA3)],
      etapes=["L'autre main plate, paume vers le haut ; la main dominante, bout des doigts réunis, posée dessus.",
              "Ouvrir la main dominante et la plaquer sur l'autre, paume contre paume."])
signe(id="practice", en="practice", fr="s'entraîner", autres=["pratiquer", "entraînement"], theme="actions",
      wikt="A@RadialFinger-PalmAcross-1@CenterChesthigh-PalmDown Frontandback", mains=2,
      photos=[("ASL A@RadialFinger-PalmAcross-1@CenterChesthigh-PalmDown.jpg", 492, RODA3),
              ("ASL A@RadialTipFinger-PalmAcross-1@CenterChesthigh-PalmDown.jpg", 501, RODA3)],
      etapes=["L'autre main, index tendu sur le côté, paume vers le bas ; la main dominante en A (poing), posée sur cet index.",
              "Frotter plusieurs fois le poing de la base au bout de l'index."])
signe(id="review", en="review", fr="réviser", autres=["révision", "revoir"], theme="actions",
      wikt="Ru@Palm-ThumbAcross-OpenB@CenterChesthigh-PalmAcross Ru@Palm-ThumbAcrossFingerDown-OpenB@CenterChesthigh-PalmAcross", mains=2,
      photos=[("ASL OpenR@Palm-ThumbAcross-OpenB@CenterChesthigh-PalmAcross.jpg", 445, RODA3),
              ("ASL OpenR@Palm-ThumbAcrossFingerDown-OpenB@CenterChesthigh-PalmAcross.jpg", 438, RODA3)],
      etapes=["L'autre main plate, paume sur le côté ; la main dominante en R (index et majeur croisés), le pouce contre cette paume.",
              "Faire basculer la main dominante vers l'avant et vers le bas, en pivotant sur le pouce."],
      origine="Utilise la lettre R, initiale de « review ».")
signe(id="improve", en="improve", fr="s'améliorer", autres=["améliorer", "progresser"], theme="actions",
      wikt="B@TipForearm-PalmBack B@Forearm-PalmBack B@BaseForearm-PalmBack", mains=2,
      photos=[("ASL B@TipForearm-PalmBack.jpg", 283, RODA3), ("ASL B@BaseForearm-PalmBack.jpg", 278, RODA3)],
      etapes=["Le bord de la main dominante (en B) posé sur l'autre avant-bras, près du poignet.",
              "Remonter vers le coude par petits bonds en arc : milieu de l'avant-bras, puis près du coude."])

# --- Décrire et comparer ---
signe(id="same", en="same / alike", fr="pareil", autres=["même", "semblable", "ressembler"], theme="decrire",
      wikt="Y@InsideChesthigh-PalmDown Sidetoside", mains=1,
      photos=[("ASL Y@InsideChesthigh-PalmDown Sidetoside 1.jpg", 498, RODA3), ("ASL Y@InsideChesthigh-PalmDown Sidetoside 2.jpg", 387, RODA3)],
      etapes=["Main en Y, paume vers le bas, devant la poitrine.",
              "La déplacer d'un côté à l'autre, entre les deux choses que l'on compare (aller, retour, aller)."])
signe(id="different", en="different", fr="différent", autres=["différente"], theme="decrire",
      wikt="1@BackFinger-FingerAcross-1@CenterChesthigh-FingerAcross 1@SideChesthigh-1@SideChesthigh", mains=2,
      photos=[("ASL 1@BackFinger-FingerAcross-1@CenterChesthigh-FingerAcross.jpg", 617, RODA3), ("ASL 1@SideChesthigh-1@SideChesthigh.jpg", 649, RODA3)],
      etapes=["Les deux index tendus, croisés l'un sur l'autre devant la poitrine.",
              "Écarter les deux mains vers les côtés."])
signe(id="correct", en="correct / right", fr="correct", autres=["juste", "exact", "vrai"], theme="decrire",
      wikt="1@RadialHand-FingerForwardAcross-1@CenterChesthigh-FingerForwardAcross", mains=2,
      photos=[("ASL 1@RadialHand-FingerForwardAcross-1@CenterChesthigh-FingerForwardAcross.jpg", 477, RODA3)],
      etapes=["Les deux index pointés vers l'avant ; la main dominante posée sur l'autre main, par le bord du pouce.",
              "Tenir les deux mains un court instant."])
signe(id="wrong", en="wrong", fr="faux", autres=["erreur", "incorrect"], theme="decrire",
      wikt="Y@Chin-PalmBack", mains=1,
      photos=[("ASL Y@Chin-PalmBack.jpg", 204, RODA3)],
      etapes=["Main en Y, paume vers soi, posée contre le menton.", "Tenir un court instant."])
signe(id="slow", en="slow", fr="lent", autres=["lentement", "lente"], theme="decrire",
      wikt="OpenB@BackHand-PalmDown OpenB@BackWrist-PalmDown", mains=2,
      photos=[("ASL OpenB@BackHand-PalmDown.jpg", 368, RODA3), ("ASL OpenB@Forearm-PalmDown.jpg", 418, RODA3)],
      etapes=["La main dominante, plate, posée sur le dos de l'autre main.",
              "La faire glisser lentement vers le poignet, et éventuellement plus haut sur l'avant-bras."])
signe(id="old", en="old", fr="vieux", autres=["âgé", "âge", "vieille"], theme="decrire",
      wikt="S@Chin S@FromChin", mains=1,
      photos=[("ASL S@Chin S@FromChin.jpg", 366, RODA3), ("ASL S@FromChin.jpg", 378, RODA3)],
      etapes=["Poing fermé (en S) sous le menton.", "Le descendre un peu, comme pour tirer sur une barbe."],
      origine="Imite une longue barbe.")
signe(id="not-yet", en="not yet / late", fr="pas encore", autres=["en retard"], theme="decrire",
      wikt="OpenB@NearSideTrunkhigh-PalmBack Nod", mains=1,
      photos=[("ASL OpenB@NearSideTrunkhigh-PalmBack Nod.jpg", 2084, RODA4)],
      etapes=["Main plate, paume vers l'arrière, le long du corps à hauteur de la taille.",
              "Plier le poignet plusieurs fois : la main fait des petits signes vers l'arrière."])
signe(id="picture", en="picture", fr="image", autres=["photo", "photographie"], theme="decrire",
      wikt="C@Sfhead-PalmForward-FlatB@InsideChestHigh-PalmAcross C@Palm-PalmForward-FlatB@CenterChesthigh-PalmAcross", mains=2,
      photos=[("ASL C@Sfhead-PalmForward-FlatB@InsideChesthigh-PalmAcross.jpg", 282, RODA3), ("ASL C@Palm-RadialAcross-FlatB@CenterChesthigh-PalmAcross.jpg", 220, RODA3)],
      etapes=["Main dominante en C près du côté du front ; l'autre main plate, paume sur le côté, devant la poitrine.",
              "Descendre la main en C jusqu'à la poser contre la paume de l'autre main, et tenir un instant."])
signe(id="photograph", en="take a picture", fr="prendre une photo", autres=["photographier"], theme="decrire",
      wikt="1@NearCheek-1@NearCheek X@NearCheek-X@NearCheek", mains=2,
      photos=[("ASL 1@NearCheek-1@NearCheek.jpg", 276, RODA3), ("ASL X@NearCheek-X@NearCheek.jpg", 279, RODA3)],
      etapes=["Les deux index levés près des joues.", "Replier les deux index en crochet."],
      origine="Imite l'utilisation d'un appareil photo.")
signe(id="page", en="page", fr="page", autres=["feuilleter", "tourner les pages"], theme="decrire",
      wikt="OpenA@Palm-ThumbDown-FlatB@CenterChesthigh-PalmUp CirclesVert", mains=2,
      photos=[("ASL OpenA@Palm-ThumbDown-FlatB@CenterChesthigh-PalmUp.jpg", 267, RODA3), ("ASL OpenA@NearPalm-ThumbDown-FlatB@CenterChesthigh-PalmUp.jpg", 213, RODA3)],
      etapes=["L'autre main plate, paume vers le haut ; le pouce de la main dominante posé sur cette paume.",
              "Faire plusieurs petits cercles : le pouce glisse sur la paume, remonte et revient, comme pour tourner des pages."],
      origine="Imite le geste de feuilleter un livre.")
signe(id="schedule", en="schedule", fr="emploi du temps", autres=["calendrier", "planning"], theme="decrire",
      wikt="4@RadialPalm-OpenB@CenterChesthigh Contact 4@UlnarPalm 4@BasePalm Contact 4@TipFinger", mains=2,
      photos=[("ASL 4@RadialPalm-OpenB@CenterChesthigh.jpg", 323, RODA3), ("ASL 4@UlnarPalm-OpenB@CenterChesthigh.jpg", 337, RODA3),
              ("ASL 4@BasePalm-OpenB@CenterChesthigh.jpg", 328, RODA3), ("ASL 4@TipFinger-OpenB@CenterChesthigh.jpg", 360, RODA3)],
      etapes=["L'autre main plate, paume vers le haut ; la main dominante en 4 (quatre doigts écartés).",
              "Brosser le bout des doigts en travers de la paume, du côté du pouce vers celui de l'auriculaire.",
              "Tourner la main dominante et brosser cette fois de la base de la paume jusqu'au bout des doigts."],
      origine="Dessine les lignes et les colonnes d'un tableau d'emploi du temps.")
signe(id="absent", en="absent / skip", fr="absent", autres=["manquer", "sécher (un cours)"], theme="decrire",
      wikt="1@NearFinger-Open8@Center-PalmDown Contact 1@NearFinger-Open8@Center-PalmDown", mains=2,
      photos=[("ASL 1@NearFinger-Open8@Center.jpg", 219, RODA3), ("ASL 1@Finger-Open8@Center.jpg", 214, RODA3)],
      etapes=["L'autre main ouverte, paume vers le bas, majeur plié vers le bas ; l'index de la main dominante juste à côté.",
              "Frapper le majeur plié avec l'index de la main dominante, sans bouger l'autre main."])
signe(id="man", en="man", fr="homme", autres=["un homme"], theme="decrire",
      wikt="A@Forehead 5@Chest-ThumbBack", mains=1,
      photos=[("ASL A@Forehead.jpg", 2553, COOPER), ("ASL 5@Chest-ThumbBack.jpg", 2377, COOPER)],
      etapes=["Main en A (poing, pouce tendu), le pouce contre le front.",
              "Descendre la main en l'ouvrant : main ouverte, doigts écartés, le pouce contre la poitrine."])


def main():
    alphabet = [{
        "l": l, "desc": d,
        "img": url_commons(f"Sign language {l}.svg"),
        "page": page_commons(f"Sign language {l}.svg"),
    } for l, d in ALPHABET.items()]
    ids = set()
    signes = []
    for s in S:
        assert s["id"] not in ids, s["id"]
        ids.add(s["id"])
        assert s["theme"] in {t["id"] for t in THEMES}, s["id"]
        assert s["etapes"] and s["photos"], s["id"]
        signes.append({
            "id": s["id"], "en": s["en"], "fr": s["fr"], "autres": s.get("autres", []), "theme": s["theme"],
            "mains": s["mains"], "maniere": s.get("maniere", ""), "etapes": s["etapes"],
            "origine": s.get("origine", ""), "note": s.get("note", ""), "wikt": s["wikt"],
            "photos": [{"url": url_commons(f, w), "page": page_commons(f), "fichier": f, "auteur": a[0], "licence": a[1]}
                       for f, w, a in s["photos"]],
        })
    donnees = {"themes": THEMES, "signes": signes, "alphabet": alphabet}
    js = ("// Fichier construit par scripts/construire_asl.py : ne pas modifier à la main.\n"
          "// Langue des signes américaine (ASL) : alphabet (domaine public) et signes en photos\n"
          "// (Wikimedia Commons, CC BY-SA), déroulés traduits du Wiktionnaire anglais (CC BY-SA 4.0).\n"
          "window.ASL_DATA = " + json.dumps(donnees, ensure_ascii=False, indent=1) + ";\n")
    with open(os.path.join(RACINE, "js", "asl-donnees.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    print(len(signes), "signes,", len(alphabet), "lettres")


if __name__ == "__main__":
    main()
