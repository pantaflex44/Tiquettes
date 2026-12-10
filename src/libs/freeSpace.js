// Gestion des emplacements libres d'une rangée, en largeurs fractionnaires
// (par pas de 0,5 module). Fonctions pures : elles ne modifient pas la rangée reçue.

const EPS = 1e-9;

/**
 * Découpe une largeur en emplacements libres : des modules entiers, plus un demi module si besoin.
 * @param {number} width Largeur à découper (en modules)
 * @returns {number[]} Liste des largeurs, par exemple 1,5 donne [1, 0.5]
 */
export const splitFreeWidth = (width) => {
	const parts = [];
	let remaining = width;
	while (remaining > EPS) {
		const step = Math.min(1, remaining);
		parts.push(step);
		remaining -= step;
	}
	return parts;
};

/**
 * Largeur libre disponible juste après le module d'indice `index`.
 * S'arrête à la fin de la rangée : un collage ou un agrandissement qui tient exactement
 * en fin de rangée reste donc possible (correction de Théo BARRAGUÉ, PR #115).
 * @param {object[]} row Rangée
 * @param {number} index Indice du module de départ
 * @returns {number} Somme des largeurs des modules libres consécutifs qui suivent
 */
export const freeWidthAfter = (row, index) => {
	let width = 0;
	for (let j = index + 1; j < row.length && row[j].free === true; j++) {
		width += row[j].span ?? 1;
	}
	return width;
};

/**
 * Prélève `width` sur les emplacements libres qui suivent le module d'indice `index`.
 * @returns {object[]|null} Nouvelle rangée, ou null s'il n'y a pas assez de place libre
 */
export const takeFreeAfter = (row, index, width) => {
	if (freeWidthAfter(row, index) < width - EPS) return null;

	const r = row.slice(0, index + 1);
	let remaining = width;
	for (let j = index + 1; j < row.length; j++) {
		const module = row[j];
		if (remaining > EPS && module.free === true) {
			const span = module.span ?? 1;
			if (span <= remaining + EPS) {
				remaining -= span;
			} else {
				r.push({ ...module, span: span - remaining });
				remaining = 0;
			}
			continue;
		}
		r.push(module);
	}
	return r;
};

/**
 * Insère, juste après le module d'indice `index`, des emplacements libres couvrant `width`.
 * @param {object} freeModule Modèle d'emplacement libre (defaultModule)
 * @returns {object[]} Nouvelle rangée
 */
export const giveFreeAfter = (row, index, width, freeModule) => {
	const frees = splitFreeWidth(width).map((span) => ({ ...freeModule, span }));
	return [...row.slice(0, index + 1), ...frees, ...row.slice(index + 1)];
};

/**
 * Regroupe les emplacements libres consécutifs : chaque série est redécoupée en modules entiers,
 * plus un demi module à la fin si besoin. Les modules occupés ne bougent pas.
 * Les modules déjà bien groupés sont conservés tels quels.
 * @param {object[]} row Rangée
 * @returns {object[]} Nouvelle rangée
 */
export const mergeFreeRuns = (row) => {
	const merged = [];
	let i = 0;
	while (i < row.length) {
		if (row[i].free !== true) {
			merged.push(row[i]);
			i++;
			continue;
		}

		let j = i;
		let width = 0;
		while (j < row.length && row[j].free === true) {
			width += row[j].span ?? 1;
			j++;
		}

		const spans = splitFreeWidth(width);
		const run = row.slice(i, j);
		const alreadyGrouped =
			spans.length === run.length &&
			spans.every((span, k) => Math.abs(span - (run[k].span ?? 1)) < EPS);
		if (alreadyGrouped) {
			merged.push(...run);
		} else {
			merged.push(...spans.map((span) => ({ ...run[0], span })));
		}
		i = j;
	}
	return merged;
};
