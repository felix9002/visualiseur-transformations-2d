# Visualiseur de transformations matricielles en 2D

## Lancer l'application
1. Décompresser le dossier.
2. Ouvrir `index.html` dans un navigateur récent (Chrome, Firefox, Edge).
3. Saisir les sommets du polygone dans la zone prévue, un point par ligne au format `x, y`.
4. Cliquer sur **Afficher le polygone**.
5. Choisir une transformation, compléter ses paramètres éventuels, puis cliquer sur **Appliquer la transformation**.

Aucun serveur ni aucune bibliothèque externe ne sont nécessaires.

## Transformations et matrices
Les points sont des vecteurs-colonnes homogènes `P = [x, y, 1]ᵀ`.

- Échelle horizontale : `[[k,0,0],[0,1,0],[0,0,1]]`
- Échelle verticale : `[[1,0,0],[0,k,0],[0,0,1]]`
- Translation : `[[1,0,a],[0,1,b],[0,0,1]]`
- Symétrie par rapport à X : `[[1,0,0],[0,-1,0],[0,0,1]]`
- Symétrie par rapport à Y : `[[-1,0,0],[0,1,0],[0,0,1]]`
- Rotation 90° antihoraire : `[[0,-1,0],[1,0,0],[0,0,1]]`
- Rotation 180° : `[[-1,0,0],[0,-1,0],[0,0,1]]`
- Rotation 270° : `[[0,1,0],[-1,0,0],[0,0,1]]`
- Homothétie de rapport k : `[[k,0,0],[0,k,0],[0,0,1]]`

Pour une matrice M et un point P, le point transformé est `P' = M × P`.

## Composition
Si on applique d'abord `T₁`, puis `T₂`, alors `P' = T₂ × T₁ × P`.
Le programme conserve la matrice totale et la met à jour avec `total = nouvelleMatrice × total`.
Ceci respecte la convention indiquée dans l'énoncé : `T₂ ◦ T₁` signifie appliquer `T₁`, puis `T₂`.

## Démonstrations intégrées
- **Triangle + 3 transformations** : échelle horizontale de facteur 1,5, rotation de 90°, puis translation (2, 1).
- **Quadrilatère + composition** : homothétie de rapport 1,5, puis rotation de 180°.
- **Translation puis rotation** : translation (3, 1), puis rotation de 90°. La matrice composée est `R × T`.

## Organisation
- `index.html` : structure de l'interface.
- `style.css` : présentation et mise en page responsive.
- `script.js` : matrices, multiplication, transformations des points, composition, historique et dessin Canvas.

## Notes
Le repère s'adapte automatiquement aux coordonnées du polygone original et transformé. Les sommets sont reliés dans l'ordre de saisie, puis le dernier est relié au premier.
