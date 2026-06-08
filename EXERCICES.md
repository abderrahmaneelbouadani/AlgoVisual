# EXERCICES D'ALGORITHMIQUE
## Module 3 - Tronç Commun - IO 2005

---

## Exercice 1: Types de données
**Question**: Quel type de donnée faut-il utiliser pour représenter:
- a) Le'âge d'une personne: _________
- b) Le prix d'un produit: _________
- c) Le nom d'un élève: _________
- d) La majorié (majarie/mineur): _________

<details>
<summary>Réponse</summary>
a) Entier (ou Réel si on veut être précis)
b) Réel
c) Chaîne
d) Booléen
</details>

---

## Exercice 2: Déclarations
**Question**: Donnez la déclaration correcte:
- a) Une variable pour stocker le nom: _________
- b) Une constante pour PI: _________
- c) Une variable pour l'âge: _________
- d) Une variable pour la moyenne: _________

<details>
<summary>Réponse</summary>
a) `Variable nom : Chaîne`
b) `Constante PI = 3.14159`
c) `Variable age : Entier`
d) `Variable moyenne : Réel`
</details>

---

## Exercice 3: Affectation
**Question**: Que valent les variables après ces affectations?
```
a ← 5
b ← 3
a ← a + b
b ← a - b
a ← a - b
```
- a = ?
- b = ?

<details>
<summary>Réponse</summary>
a = 3, b = 2 (les valeurs sont échangées!)
</details>

---

## Exercice 4: Trace d'exécution
**Question**: Complétez la trace:
```
Algo: x ← 10
      y ← 5
      z ← x + y
      x ← x - y
```
| Étape | x | y | z |
|-------|---|---|---|
| 1 | 10 | ? | ? |
| 2 | 10 | 5 | ? |
| 3 | 10 | 5 | 15 |
| 4 | ? | 5 | 15 |

<details>
<summary>Réponse</summary>
| Étape | x | y | z |
|-------|---|---|---|
| 1 | 10 | ? | ? |
| 2 | 10 | 5 | ? |
| 3 | 10 | 5 | 15 |
| 4 | 5 | 5 | 15 |
</details>

---

## Exercice 5: Si/Sinon
**Question**: Que affiche cet algorithme si note = 12?
```
Si note >= 10 Alors
    Écrire "Admis"
Sinon
    Écrire "Refusé"
FinSi
```

<details>
<summary>Réponse</summary>
"Admis" (car 12 >= 10)
</details>

---

## Exercice 6: SinonSi multiple
**Question**: Que affiche cet algorithme si note = 14?
```
Si note >= 16 Alors
    Écrire "TB"
SinonSi note >= 14 Alors
    Écrire "B"
SinonSi note >= 12 Alors
    Écrire "AB"
Sinon
    Écrire "Insuffisant"
FinSi
```

<details>
<summary>Réponse</summary>
"B" (Bien)
</details>

---

## Exercice 7: Écrire la sortie
**Question**: Quelle est la sortie?
```
a ← 5
b ← 3
Écrire "La somme = ", a + b
```

<details>
<summary>Réponse</summary>
"La somme = 8"
</details>

---

## Exercice 8: Conditions composées
**Question**: Que vaut condition?
```
age ← 20
nationalite ← "Marocaine"
condition ← (age >= 18) Et (nationalite = "Marocaine")
```

<details>
<summary>Réponse</summary>
Vrai (les deux conditions sont vraies)
</details>

---

## Exercice 9: Échange de variables
**Question**: Montrez comment échanger a et b:
```
a ← 10
b ← 20
// Ajoutez le code pour échanger
```

<details>
<summary>Réponse</summary>
```
temp ← a
a ← b
b ← temp
// OU (sans variabletemp possible)
// a ← a + b
// b ← a - b  
// a ← a - b
```
</details>

---

## Exercice 10: Prix avec TTC
**Question**: Écrire l'algorithme:
- Lire le prix HT
- Ajouter TVA (20%)
- Afficher le prix TTC

<details>
<summary>Réponse</summary>
```
Algorithme PrixTTC
Variable prixHT, prixTTC : Réel
Début
    Écrire "Prix HT : "
    Lire prixHT
    prixTTC ← prixHT * 1.20
    Écrire "Prix TTC : ", prixTTC
Fin
```
</details>

---

## Exercice 11: Maximum de deux nombres
**Question**: Écrire un algorithme qui affiche le plus grand

<details>
<summary>R��ponse</summary>
```
Algorithme Maximum
Variable a, b : Entier
Début
    Écrire "a = " ; Lire a
    Écrire "b = " ; Lire b
    Si a > b Alors
        Écrire "Max = ", a
    Sinon
        Écrire "Max = ", b
    FinSi
Fin
```
</details>

---

## Exercice 12: Validation d'âge
**Question**: Écrire un algorithme:
- Lire l'âge
- Si < 18: "Mineur"
- Si >= 18: "Majeur"

<details>
<summary>Réponse</summary>
```
Algorithme Majorite
Variable age : Entier
Début
    Écrire "Âge : " ; Lire age
    Si age < 18 Alors
        Écrire "Mineur"
    Sinon
        Écrire "Majeur"
    FinSi
Fin
```
</details>

---

## CORRIGÉ SUMMAIRE

| Ex | Réponse |
|----|---------|
| 1 | a)Entier b)Réel c)Chaîne d)Booléen |
| 2 | Voir réponses ci-dessus |
| 3 | a=3, b=2 |
| 4 | Voir table |
| 5 | Admis |
| 6 | B |
| 7 | La somme = 8 |
| 8 | Vrai |
| 9 | temp ← a; a ← b; b ← temp |
| 10 | PrixHT * 1.20 |
| 11 | Si a > b alors a sinon b |
| 12 | Si age < 18 alors Mineur sinon Majeur |