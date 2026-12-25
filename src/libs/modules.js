/**
 Tiquettes - Générateur d'étiquettes pour tableaux et armoires électriques
 Copyright (C) 2024-2026 Christophe LEMOINE

 This program is free software: you can redistribute it and/or modify
 it under the terms of the GNU Affero General Public License as published by
 the Free Software Foundation, either version 3 of the License, or
 (at your option) any later version.

 This program is distributed in the hope that it will be useful,
 but WITHOUT ANY WARRANTY; without even the implied warranty of
 MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 GNU Affero General Public License for more details.

 You should have received a copy of the GNU Affero General Public License
 along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import schemaFunctions from "../schema_functions.json" with { type: "json" };
import { VITE_ALLOWED_MODULES, VITE_DEFAULT_ID } from "./config.js";
import * as projects from "./projects.js";
import * as rows from "./rows.js";

/**
 * Retourne la liste des modules par leurs fonction schématiques
 * @param {object} swb Données du tableau électrique
 * @returns Liste des modules groupés par leurs fonction schématiques
 */
export const listGroupBySchemaFuncs = (swb) => {
	const m = {};
	swb.rows.forEach((row) => {
		row.forEach((module) => {
			if (Object.keys(schemaFunctions).includes(module.func)) {
				if (!m[module.func]) m[module.func] = [];
				m[module.func].push(module);
			}
		});
	});
	return m;
};

/**
 * Retourne un module par son identifiant
 * @param {object} swb Données du tableau électrique
 * @param {string} moduleId Identifiant du module
 * @returns Module trouvé, null le cas échéant
 */
export const getById = (swb, moduleId) => {
	let m = null;
	for (const row of swb.rows) {
		for (const module of row) {
			if (module.id === moduleId) {
				m = module;
				break;
			}
		}
	}
	return m;
};

/**
 * Retourne un module non libre par son identifiant. Retourne le module et sa position.
 * @param {object} swb Données du tableau électrique
 * @param {string} moduleId Identifiant du module
 * @returns Module trouvé, null le cas échéant
 */
export const getNonFreeById = (swb, moduleId) => {
	const indexes = { row: -1, module: -1 };
	let m = { module: null, indexes };

	swb.rows.forEach((row, ri) => {
		row.forEach((module, mi) => {
			if (!m.module && module.id === moduleId && !module.free) {
				m = { ...m, module, indexes: { ...indexes, row: ri, module: mi } };
			}
		});
	});

	return m;
};

/**
 * Retourne un module de type contacteur par son identifiant
 * @param {object} swb Données du tableau électrique
 * @param {string} kcId Identifiant du contacteur
 * @returns Module trouvé, null le cas échéant
 */
export const getByKcId = (swb, kcId) => {
	let m = null;
	for (const row of swb.rows) {
		for (const module of row) {
			if (module.kcId === kcId) {
				m = module;
				break;
			}
		}
	}
	return m;
};

/**
 * Corrige automatiquement les identifiants orphelins
 * @param {object} swb Données du tableau électrique
 * @returns Données du tableau électrique avec les identifiants corrigés
 */
export const autoCorrect = (swb) => {
	const reIndentedSwb = swb;
	let rs = reIndentedSwb.rows ?? [];
	const ids = [];
	(swb.rows ?? []).forEach((row) => {
		row.forEach((module) => {
			if (!module.free && module.id.trim() !== "") {
				ids.push(module.id.trim());
			}
		});
	});

	rs = rs.map((row) => {
		return row.map((module) => {
			if (module.free) {
				return {
					...module,
					id: "",
				};
			}

			if (module.id.trim() === "") {
				let count = 1;
				while (ids.includes(`${VITE_DEFAULT_ID}${count}`)) count++;

				ids.push(`${VITE_DEFAULT_ID}${count}`);
				return {
					...module,
					id: `${VITE_DEFAULT_ID}${count}`,
				};
			}

			return module;
		});
	});

	return { ...reIndentedSwb, rows: rs };
};

// APP.jsx - reassignAllModules
/**
 * Modifie un identifiant.
 * @param {object} swb Données du tableau électrique
 * @param {string} originalId Identifiant original à remplacer
 * @param {string} newId Identifiant de remplacement
 * @returns Données du tableau électrique avec l'identifiant remplacé
 */
export const replaceAllIDs = (swb, originalId, newId) => {
	if (originalId && originalId !== newId) {
		const rs = swb.rows.map((row) => {
			return row.map((module) => {
				let mm = { ...module };

				if (module.parentId === originalId) {
					mm = { ...mm, parentId: newId };
				}

				if (module.associateId === originalId) {
					mm = { ...mm, associateId: newId };
				}

				const kcId_a = (module.kcId ?? "").split("|").map((k) => k.trim());
				if (kcId_a.includes(originalId)) {
					mm = {
						...mm,
						kcId: kcId_a.map((k) => (k === originalId ? newId : k)).join("|"),
					};
				}

				return mm;
			});
		});

		return autoCorrect({ ...swb, rows: rs });
	}
	return swb;
};

/**
 * Ordonne, et ré-assigne automatiquement les identifiants des modules du tableau électrique.
 * @param {object} swb Données du tableau électrique
 * @returns Données du tableau électrique contenant les rangées ré-ordonnées
 */
export const autoReassign = (swb) => {
	const correctedSwb = autoCorrect(swb);

	let counters = {};
	let from = {};

	// get all modules id from no auto id assignment
	const keepThem = correctedSwb.rows
		.flatMap((row) => {
			return row.map((module) => {
				if ((module.noAutoId ?? false) === true) {
					return module.id;
				}
				return null;
			});
		})
		.filter((kt) => kt !== null);

	// re-assign modules id
	let rs = correctedSwb.rows.map((row) => {
		return row.map((module) => {
			if (module.free) {
				return {
					...module,
					id: "",
				};
			}

			let newModuleId = module.id;
			if ((module.noAutoId ?? false) !== true) {
				let func = (module.func ?? "").trim().toUpperCase();
				if (func === "") func = VITE_DEFAULT_ID;

				do {
					counters = { ...counters, [func]: (counters[func] ?? 0) + 1 };
					newModuleId = `${func}${counters[func]}`;
				} while (keepThem.includes(newModuleId));
			}
			from = { ...from, [module.id]: newModuleId };

			return {
				...module,
				id: newModuleId,
			};
		});
	});

	// re-assign parents, associates and key contacts
	rs = rs.map((row) => {
		return row.map((module) => {
			let mm = { ...module };

			if (from[module.parentId]) {
				mm = {
					...mm,
					parentId: from[module.parentId],
				};
			}

			if (from[module.associateId]) {
				mm = {
					...mm,
					associateId: from[module.associateId],
				};
			}

			mm = {
				...mm,
				kcId: (mm.kcId ?? "")
					.split("|")
					.map((k) => {
						if (from[k]) return from[k];
						return null;
					})
					.filter((k) => k !== null)
					.join("|"),
			};

			return mm;
		});
	});

	return { ...swb, rows: rs };
};

/**
 * Retourne la position d'un module depuis son identifiant.
 * @param {object} swb Données du tableau électrique
 * @param {string} id Identifiant du module à trouver
 * @returns Position du module trouvé. Index de la rangée, base 0, (rowIndex), Index du module dans la rangée (moduleIndex), base 0, largeur du module (span), et la position globale dans le tableau (position), base 0.
 */
export const getPositionById = (swb, id) => {
	let modulePosition = swb.rows
		.map((row, y) => {
			let s = 0;
			const r = row
				.map((module, x) => {
					if (module.id === id) {
						return {
							rowIndex: y,
							moduleIndex: x,
							span: module.span ?? 1,
							position: s,
						};
					}
					s += module.span ?? 1;
					return null;
				})
				.filter((r) => r !== null);
			return r.length > 0 ? r[0] : null;
		})
		.filter((r) => r !== null);
	if (Array.isArray(modulePosition) && modulePosition.length > 0) {
		modulePosition = modulePosition[0];
	}

	return modulePosition;
};

/**
 * Retourne la vrai position d'un module depuis son emplacement.
 * @param {object} swb Données du tableau électrique
 * @param {int} rowPosition Position de la rangée
 * @param {int} modulePosition Position du module
 * @returns Position du module trouvé.
 */
export const getTrueModulePosition = (swb, rowPosition, modulePosition) => {
	if (!swb) return 0;
	const rowIndex = rowPosition - 1;
	const row = swb.rows[rowIndex];
	let count = 0;
	for (let i = 0; i < modulePosition - 1; i++) {
		const module = row[i];
		count += module.span - 1;
	}
	return count + modulePosition;
};

/**
 * Retourne si un module peut être placé dans un emplacement donné
 * @param {object} swb
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @param {int} span Espace nécessaire pour le module
 * @returns True, il y a assez d'espace pour le module, sinon, False
 */
export const hasNeededSpace = (swb, rowIndex, moduleIndex, span) => {
	const row = swb.rows[rowIndex];

	if (span <= row[moduleIndex].span)
		return { error: false, needed: span, missing: 0 };

	const start = moduleIndex + 1;
	const count = span - row[moduleIndex].span;

	for (let i = start; i < start + count; i++) {
		if (i >= row.length || !row[i].free || row[i].span !== 1) {
			return {
				error: true,
				needed: span,
				missing: count - (i - start),
			};
		}
	}

	return { error: false, needed: span, missing: 0 };
};

/**
 * Retourne le module suivant
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Module trouvé ou null le cas échéant
 */
export const getNextModule = (swb, rowIndex, moduleIndex) => {
	const row = swb.rows[rowIndex];
	const currentModule = row[moduleIndex];
	return moduleIndex + currentModule.span <= swb.stepsPerRows
		? row[moduleIndex + 1]
		: null;
};

/**
 * Retourne le module précédent
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Module trouvé ou null le cas échéant
 */
export const getPrevModule = (swb, rowIndex, moduleIndex) => {
	const rs = swb.rows;
	const row = rs[rowIndex];
	return moduleIndex - 1 >= 0 ? row[moduleIndex - 1] : null;
};

/**
 * Retourne si un module peut être agrandi d'un espacement
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 * @returns
 */
export const growAllowed = (swb, rowIndex, moduleIndex) => {
	const nextModule = getNextModule(swb, rowIndex, moduleIndex);
	if (!nextModule?.free || nextModule?.span !== 1) return false;
	return true;
};

/**
 * Augmente la largeur d'un module d'un espacement
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 */
export const grow = (swb, rowIndex, moduleIndex) => {
	if (growAllowed(swb, rowIndex, moduleIndex)) {
		const nextModuleIndex = moduleIndex + 1;
		const rs = swb.rows.map((row, i) => {
			if (i !== rowIndex) return row;

			let deleted = false;
			const r = row.map((module, j) => {
				if (j !== moduleIndex) {
					if (j === nextModuleIndex && !deleted) {
						deleted = true;
						return null;
					}
					return module;
				}
				return { ...module, span: module.span + 1 };
			});

			return r.filter((rr) => rr !== null);
		});

		return autoCorrect({ ...swb, rows: rs });
	}

	return swb;
};

/**
 * Retourne si un module peut être rétréci d'un espacement
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 * @returns
 */
export const shrinkAllowed = (swb, rowIndex, moduleIndex) => {
	const row = swb.rows[rowIndex];
	const currentModule = row[moduleIndex];

	return currentModule.span > 1;
};

/**
 * Diminue la largeur d'un module d'un espacement
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 */
export const shrink = (swb, rowIndex, moduleIndex) => {
	if (shrinkAllowed(swb, rowIndex, moduleIndex)) {
		const rs = swb.rows.map((row, i) => {
			if (i !== rowIndex) return row;

			const r = row.map((module, j) => {
				if (j !== moduleIndex) return module;

				const s = module.span - 1;
				const h = s <= 1 ? "none" : module.half;
				return { ...module, span: s, half: h };
			});

			r.splice(moduleIndex + 1, 0, { ...projects.defaultModule });

			return r;
		});

		return autoCorrect({ ...swb, rows: rs });
	}

	return swb;
};

/**
 * Supprime les données relative à un module en fonction de sa position
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 */
export const clear = (swb, rowIndex, moduleIndex) => {
	const currentModule = swb.rows[rowIndex][moduleIndex];

	if (!currentModule.free) {
		const rs = swb.rows.map((row, i) => {
			if (i !== rowIndex) return row;

			const r = row.map((module, j) => {
				if (j !== moduleIndex) return module;

				return { ...projects.defaultModule, span: 1 };
			});

			for (let o = 0; o < currentModule.span - 1; o++) {
				r.splice(moduleIndex + 1, 0, { ...projects.defaultModule });
			}

			return r;
		});

		return autoCorrect({ ...swb, rows: rs });
	}

	return swb;
};

/**
 * Indique si un module peut être déplacé sur la gauche
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns True, le module peut se déplacer d'un emplacement sur la gauche, sinon, False
 */
export const moveLeftAllowed = (swb, rowIndex, moduleIndex) => {
	const row = swb.rows[rowIndex];
	const currentModule = row[moduleIndex];
	const prevModule = getPrevModule(swb, rowIndex, moduleIndex);

	return (
		(!currentModule.free || (currentModule.free && currentModule.span > 1)) &&
		prevModule?.free === true &&
		prevModule?.span === 1
	);
};

/**
 * Déplace un module d'une place sur la gauche
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 */
export const moveOnLeft = (swb, rowIndex, moduleIndex) => {
	const rs = swb.rows;
	const row = rs[rowIndex];
	const currentModule = row[moduleIndex];
	const prevModule = getPrevModule(swb, rowIndex, moduleIndex);

	if (
		(!currentModule.free || (currentModule.free && currentModule.span > 1)) &&
		prevModule?.free === true &&
		prevModule?.span === 1
	) {
		row[moduleIndex - 1] = currentModule;
		row[moduleIndex] = prevModule;
		rs[rowIndex] = row;
		return autoCorrect({ ...swb, rows: rs });
	}

	return swb;
};

/**
 * Indique si un module peut être déplacé sur la droite
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns True, le module peut se déplacer d'un emplacement sur la droite, sinon, False
 */
export const moveRightAllowed = (swb, rowIndex, moduleIndex) => {
	const row = swb.rows[rowIndex];
	const currentModule = row[moduleIndex];

	const nextModule = getNextModule(swb, rowIndex, moduleIndex);

	return (
		(!currentModule.free || (currentModule.free && currentModule.span > 1)) &&
		nextModule?.free === true &&
		nextModule?.span === 1
	);
};

/**
 * Déplace un module d'une place sur la droite
 * @param {object} swb Données du tableau électrique
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @returns Données du tableau électrique modifiées
 */
export const moveOnRight = (swb, rowIndex, moduleIndex) => {
	const rs = swb.rows;
	const row = rs[rowIndex];
	const currentModule = row[moduleIndex];

	const nextModule = getNextModule(swb, rowIndex, moduleIndex);

	if (
		(!currentModule.free || (currentModule.free && currentModule.span > 1)) &&
		nextModule?.free === true &&
		nextModule?.span === 1
	) {
		row[moduleIndex + 1] = currentModule;
		row[moduleIndex] = nextModule;
		rs[rowIndex] = row;
		return autoCorrect({ ...swb, rows: rs });
	}

	return swb;
};

/**
 * Retourne si un emplacement est apte à recevoir la copie d'un module
 * @param {object} swb Données du projet
 * @param {object} fromModule Module source à copier
 * @param {int} toRowIndex Index de la rangée du module cible
 * @param {int} toModuleIndex Index dans la rangée du module cible
 * @returns True, il est possible de coller le module dans l'emplacement cible, sinon, False
 */
export const pasteAllowed = (swb, fromModule, toRowIndex, toModuleIndex) => {
	const rs = swb.rows;

	const toRow = rs[toRowIndex];
	const toModule = toRow[toModuleIndex];

	if (toModule.span >= fromModule.span) return true;

	let count = toModuleIndex - 1 + toModule.span;
	for (let i = 1; i < fromModule.span; i++) {
		const nextModuleIndex = toModuleIndex + i;
		const nextModule = toRow[nextModuleIndex];
		if (!nextModule) return false;

		count += nextModule.span;
		if (count > swb.stepsPerRows) return false;

		if (nextModule.span !== 1) return false;
	}

	return true;
};

/**
 * Duplique ou déplace un module dans le tableau électrique
 * @param {object} swb Données du projet
 * @param {object} fromModule Module source à copier
 * @param {int} toRowIndex Index de la rangée du module cible
 * @param {int} toModuleIndex Index dans la rangée du module cible
 * @param {boolean} move True, le module est déplacé, False, le module est dupliqué
 * @returns Données du tableau électrique modifiées
 */
export const copyTo = (
	swb,
	fromModule,
	toRowIndex,
	toModuleIndex,
	move = false,
) => {
	if (!pasteAllowed(swb, fromModule, toRowIndex, toModuleIndex)) {
		return false;
	}

	const fromModulePosition = getPositionById(swb, fromModule.id);

	let deleteLength = 0;
	let addLength = 0;
	const rs = swb.rows.map((row, i) => {
		let r = row.map((module, j) => {
			if (
				move &&
				i === fromModulePosition.rowIndex &&
				j === fromModulePosition.moduleIndex
			) {
				return { ...projects.defaultModule, span: module.span };
			}

			if (i !== toRowIndex) return module;

			if (j === toModuleIndex) {
				deleteLength = fromModule.span - module.span;
				addLength += module.span - fromModule.span;
			}

			// si le module qui va réceptionner le presse-papier est trop petit, on supprime les modules libres nécessaires pour libérer la place avant collage.
			if (j > toModuleIndex && deleteLength > 0 && module.free) {
				deleteLength--;
				return null;
			}

			if (j !== toModuleIndex) return module;

			return {
				...module,
				id: move ? fromModule.id : projects.getNextId(swb, fromModule.id),
				free: fromModule.free,
				span: fromModule.span,
				icon: fromModule.icon,
				icon2: fromModule.icon2 ?? null,
				text: fromModule.text,
				desc: fromModule.desc,
				parentId: fromModule.parentId,
				srcId: fromModule.srcId,
				kcId: fromModule.kcId,
				kcType: fromModule.kcType,
				kcOrder: fromModule.kcOrder,
				partialKc: fromModule.partialKc,
				onlyChilds: fromModule.onlyChilds,
				noAutoId: fromModule.noAutoId,
				func: fromModule.func,
				crb: fromModule.crb,
				modtype: fromModule.modtype,
				type: fromModule.type,
				current: fromModule.current,
				sensibility: fromModule.sensibility,
				coef: fromModule.coef,
				pole: fromModule.pole,
				vref: fromModule.vref,
				wire: fromModule.wire,
				line: fromModule.line,
				grp: fromModule.grp,
				associateId: fromModule.associateId,
			};
		});

		r = r.filter((rr) => rr !== null);

		// si le module qui a réceptionné le presse-papier est désormais plus petit, alors on compense en ajoutant des modules libres
		if (addLength > 0) {
			for (let al = 0; al < addLength; al++) {
				r.splice(toModuleIndex + 1, 0, { ...projects.defaultModule });
			}
			addLength = 0;
		}

		return r;
	});

	return autoCorrect({ ...swb, rows: rs });
};

/**
 * Retourne si un emplacement est apte à recevoir un module
 * @param {object} swb Données du projet
 * @param {object} fromModule Module source à échanger
 * @param {int} toRowIndex Index de la rangée du module cible
 * @param {int} toModuleIndex Index dans la rangée du module cible
 * @returns True, il est possible d'échanger le module source vers cet emplacement cible, sinon, False
 */
export const switchAllowed = (swb, fromModule, toRowIndex, toModuleIndex) => {
	const toRow = swb.rows[toRowIndex];
	const toModule = toRow[toModuleIndex];
	if (
		!toModule.free &&
		toModule.span === fromModule.span &&
		toModule.id !== fromModule.id
	)
		return true;

	return false;
};

/**
 * Interverti 2 modules
 * @param {object} swb Données du projet
 * @param {object} fromModule Module source à échanger
 * @param {int} toRowIndex Index de la rangée du module cible
 * @param {int} toModuleIndex Index dans la rangée du module cible
 * @returns Données du tableau électrique modifiées
 */
export const switchAction = (swb, fromModule, toRowIndex, toModuleIndex) => {
	if (!switchAllowed(swb, fromModule, toRowIndex, toModuleIndex)) {
		return false;
	}

	const fromModulePosition = getPositionById(swb, fromModule.id);

	let prems = null;
	let snds = null;
	swb.rows.forEach((row, i) => {
		row.forEach((module, j) => {
			if (
				i === fromModulePosition.rowIndex &&
				j === fromModulePosition.moduleIndex
			) {
				prems = module;
			}
			if (i === toRowIndex && j === toModuleIndex) {
				snds = module;
			}
		});
	});
	if (prems === null || snds === null) {
		return false;
	}

	const rs = swb.rows.map((row, i) => {
		let r = row.map((module, j) => {
			if (i === toRowIndex && j === toModuleIndex) {
				return prems;
			}

			if (
				i === fromModulePosition.rowIndex &&
				j === fromModulePosition.moduleIndex
			) {
				return snds;
			}

			return module;
		});

		r = r.filter((rr) => rr !== null);

		return r;
	});

	return autoCorrect({ ...swb, rows: rs });
};

/**
 * Scinde un module en deux, vers la gauche, ou vers la droite
 * @param {object} swb Données du projet
 * @param {int} rowIndex Index de la rangée
 * @param {int} moduleIndex Index du module dans la rangée
 * @param {string} mode "left", scinde la module sur la gauche, "right", scinde le module vers la droite, "none", annulé l'opération
 * @returns Données du tableau électrique modifiées
 */
export const halve = (swb, rowIndex, moduleIndex, mode) => {
	const rs = swb.rows;
	const row = rs[rowIndex];
	const currentModule = row[moduleIndex];

	if (
		!currentModule.free &&
		(mode === "none" || mode === "left" || mode === "right")
	) {
		row[moduleIndex] = {
			...currentModule,
			half: mode,
		};
		rs[rowIndex] = row;

		return autoCorrect({ ...swb, rows: rs });
	}

	return swb;
};

export const getLastUsedSpaceIndex = (swb, rowIndex) => {
	const rs = swb.rows;
	const row = rs[rowIndex];

	return (
		Math.max(
			...row.map((m) => {
				if (m.free) return 0;
				const position = getPositionById(swb, m.id);
				const truePosition =
					getTrueModulePosition(
						swb,
						position.rowIndex + 1,
						position.moduleIndex + 1,
					) +
					(m.span - 1);

				return truePosition;
			}),
		) - 1
	);
};
