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

import { satisfies } from "compare-versions";
import * as pkg from "../../package.json" with { type: "json" };
import { sanitizeFileName } from "../others/files.js";
import schemaSources from "../schema_sources.json" with { type: "json" };
import swbIcons from "../switchboard_icons.json" with { type: "json" };
import {
	VITE_APP_API_URL,
	VITE_APP_MODE,
	VITE_APP_VERSION_RANGE,
	VITE_AUTO_ADD_RPS,
	VITE_DEFAULT_DESC,
	VITE_DEFAULT_ICON,
	VITE_DEFAULT_ID,
	VITE_DEFAULT_PROJECT_NAME,
	VITE_DEFAULT_PROJECT_TYPE,
	VITE_DEFAULT_ROWHEIGHT,
	VITE_DEFAULT_ROWS,
	VITE_DEFAULT_STEPSIZE,
	VITE_DEFAULT_STEPSPERROW,
	VITE_DEFAULT_TEXT,
	VITE_SOURCES,
	VITE_VREF_230V,
} from "./config.js";
import { autoCorrect } from "./modules.js";
import { generateUUID } from "./others.js";
import * as themes from "./themes.js";

export const defaultFirstpageOptions = {
	infos: {
		// to switchboad.firstPageInfos
		from: {
			logo: null,
			name: null,
			siret: null,
			postalAddress: null,
			email: null,
			phone: null,
		},
		to: {
			name: null,
			postalAddress: null,
			email: null,
			phone: null,
		},
	},
	views: {
		// to printOptions.firstPageView
		projectName: true,
		projectVersion: true,
		projectCreated: true,
		projectUpdated: true,
		projectType: true,
		from: {
			logo: false,
			name: false,
			siret: false,
			postalAddress: false,
			email: false,
			phone: false,
		},
		to: {
			name: false,
			postalAddress: false,
			email: false,
			phone: false,
		},
	},
};

export const defaultPrintOptions = {
	lang: "fr_FR",
	firstPage: false,
	labels: true,
	summary: false,
	schema: false,
	modulelist: false,
	freeModules: false,
	pdfOptions: {
		openWindow: true,
		autoPrint: false,
		schemaGridColor: [230, 230, 230],
		labelsCutLines: true,
		printCurrents: false,
		labelsPrintFormat: "A4",
		schemaPrintFormat: "A4",
		summaryPrintFormat: "A4",
		schemaFolioStart: 1,
		firstPageView: { ...defaultFirstpageOptions.views },
	},
};

export const defaultSources = (VITE_SOURCES ?? "")
	.split("|")
	.filter(
		(id) => id.trim() !== "" && Object.keys(schemaSources).includes(id.trim()),
	)
	.map((id) => ({ ...schemaSources[id], id }));

export const defaultModule = {
	id: "",
	icon: VITE_DEFAULT_ICON === "" ? null : VITE_DEFAULT_ICON,
	text: VITE_DEFAULT_TEXT,
	desc: VITE_DEFAULT_DESC,
	func: "",
	type: "",
	crb: "",
	modtype: "",
	current: "",
	vref: VITE_VREF_230V,
	sensibility: "",
	coef: 0.5,
	pole: "",
	wire: "",
	line: "",
	grp: "",
	parentId: "",
	srcId: "",
	kcId: "",
	kcType: "NO",
	kcOrder: "after",
	partialKc: false,
	onlyChilds: true,
	noAutoId: false,
	free: true,
	span: 1,
	half: "none",
	associateId: "",
	icon2: null, // pictogramme secondaire (facultatif)
};

/**
 * Créé de nouvelles rangées
 * @param {*} steps Largeur des modules
 * @param {*} rowsCount Nombre de rangées
 * @returns Liste des rangées vides nouvellement créées
 */
export const createNewRows = (steps, rowsCount) => {
	return Array(rowsCount)
		.fill([])
		.map((_, i) =>
			Array(steps)
				.fill({ ...defaultModule })
				.map((q, j) => ({
					...q,
					id: `${VITE_DEFAULT_ID}${j + 1 + ((i + 1) * steps - steps)}`,
				})),
		);
};

export const defaultProject = {
	appversion: pkg.version,

	prjid: generateUUID(),
	prjname: VITE_DEFAULT_PROJECT_NAME,
	prjcreated: new Date(),
	prjupdated: new Date(),
	prjversion: 1,
	projectType: VITE_DEFAULT_PROJECT_TYPE,

	theme: themes.defaultTheme,

	height: VITE_DEFAULT_ROWHEIGHT,
	stepsPerRows: VITE_DEFAULT_STEPSPERROW,
	stepSize: VITE_DEFAULT_STEPSIZE,
	rows: createNewRows(VITE_DEFAULT_STEPSPERROW, VITE_DEFAULT_ROWS),

	sources: [...defaultSources],
	autoAddRps: true,
	withGroundLine: false,

	schemaMonitor: false,
	switchboardMonitor: false,

	summaryColumnRow: false,
	summaryColumnPosition: false,
	summaryColumnType: true,
	summaryColumnId: true,
	summaryColumnFunction: true,
	summaryColumnLabel: true,
	summaryColumnDescription: true,

	firstPageInfos: { ...defaultFirstpageOptions.infos },
	printOptions: { ...defaultPrintOptions },
};

/**
 * Vérifie si la version du projet est bien exploitable
 * @param {object} swb Données du tableau électrique
 * @returns True, le projet est exploitable, sinon, False
 */
export const verifyVersion = (swb) => {
	if (!swb.appversion) {
		alert(
			`Ce projet a été réalisé avec une version inconnue de ${pkg.title}.\n\nImpossible de l'éditer.`,
		);
		return false;
	}

	const appVersion = swb.appversion;
	if (!satisfies(appVersion, VITE_APP_VERSION_RANGE)) {
		alert(
			`Ce projet a été réalisé avec une version trop ancienne de ${pkg.title}.\n\nVersion du projet: ${appVersion}\nVersions supportées: ${VITE_APP_VERSION_RANGE}\n\nImpossible de l'éditer.`,
		);
		return false;
	}

	return true;
};

/**
 * Met à jour les données d'un projet en fonction de sa version initiale
 * @param {object} swb Données du tableau électrique
 * @returns Données du tableau électrique mises à jour
 */
export const autoUpdateProperties = (swb) => {
	const theme = themes.themeEngineCompatibility(swb);

	return {
		...swb,

		// <1.5.0  : add project metas
		// >=1.5.0 : convert data types
		prjcreated: swb.prjcreated ? new Date(swb.prjcreated) : new Date(),
		prjupdated: swb.prjupdated ? new Date(swb.prjupdated) : new Date(),
		prjversion: swb.prjversion ? parseInt(swb.prjversion, 10) : 1,
		// <2.0.0
		projectType: swb.projectType ?? VITE_DEFAULT_PROJECT_TYPE,
		withGroundLine:
			swb.withGroundLine === true || swb.withGroundLine === false
				? swb.withGroundLine
				: false,
		schemaMonitor:
			swb.schemaMonitor === true || swb.schemaMonitor === false
				? swb.schemaMonitor
				: false,
		switchboardMonitor:
			swb.switchboardMonitor === true || swb.switchboardMonitor === false
				? swb.switchboardMonitor
				: false,
		summaryColumnRow:
			swb.summaryColumnRow === true || swb.summaryColumnRow === false
				? swb.summaryColumnRow
				: false,
		summaryColumnPosition:
			swb.summaryColumnPosition === true || swb.summaryColumnPosition === false
				? swb.summaryColumnPosition
				: false,
		summaryColumnType:
			swb.summaryColumnType === true || swb.summaryColumnType === false
				? swb.summaryColumnType
				: true,
		summaryColumnId:
			swb.summaryColumnId === true || swb.summaryColumnId === false
				? swb.summaryColumnId
				: true,
		summaryColumnFunction:
			swb.summaryColumnFunction === true || swb.summaryColumnFunction === false
				? swb.summaryColumnFunction
				: true,
		summaryColumnLabel:
			swb.summaryColumnLabel === true || swb.summaryColumnLabel === false
				? swb.summaryColumnLabel
				: true,
		summaryColumnDescription:
			swb.summaryColumnDescription === true ||
			swb.summaryColumnDescription === false
				? swb.summaryColumnDescription
				: true,
		// <2.0.5
		stepSize: swb.stepSize ?? VITE_DEFAULT_STEPSIZE,
		// <2.1.4
		theme,
		// <2.2.2
		prjid: swb.prjid ?? generateUUID(),
		// <2.2.8
		// deprecated: withDb, db
		sources: swb.sources ?? [...defaultSources],
		// <2.2.9
		autoAddRps: swb.autoAddRps ?? VITE_AUTO_ADD_RPS,
	};
};

/**
 * Indique si aucun module n'a encore été ajouté au tableau électrique
 * @param {object} swb Données du tableau électrique
 * @returns True, le tableau est vide, sinon False
 */
export const isEmptySwitchboard = (swb) => {
	let isEmpty = true;

	if (!swb?.rows) return isEmpty;

	for (let i = 0; i < swb.rows.length; i++) {
		for (let j = 0; j < swb.rows[i].length; j++) {
			if (swb.rows[i][j].free === false) {
				isEmpty = false;
				break;
			}
		}
		if (isEmpty === false) break;
	}

	return isEmpty;
};

/**
 * Retourne la liste des identifiants valides
 * @param {object} swb Données du tableau électrique
 * @returns Liste des identifiants valides
 */
export const getMemoïzedIDs = (swb) => {
	const ids = [];
	swb.rows.forEach((row) => {
		row.forEach((module) => {
			if (!module.free && module.id.trim() !== "") {
				ids.push(module.id.trim());
			}
		});
	});
	return ids;
};

/**
 * Retourne l'identifiant suivant en fonction d'un identifiant passé en paramètre
 * @param {object} swb Données du tableau électrique
 * @param {string} id Identifiant de base
 * @returns Identifiant suivant
 */
export const getNextId = (swb, id) => {
	const allMemoizedIds = getMemoïzedIDs(swb);

	if (allMemoizedIds.includes(id)) {
		const ii = id.split("_");
		let count = 1;
		while (allMemoizedIds.includes(`${ii[0]}_${count}`)) count++;
		return `${ii[0]}_${count}`;
	}
	return id;
};

/**
 * Retourne le prochain identifiant libre
 * @param {object} swb Données du tableau électrique
 * @returns Prochain identifiant non utilisé
 */
export const getLastFreeID = (swb) => {
	if (!swb?.rows) return false;

	const rows = swb.rows;

	const ids = [];
	rows.forEach((row) => {
		row.forEach((module) => {
			ids.push(module.id);
		});
	});

	let found = "";
	let count = 1;
	while (ids.includes(`${VITE_DEFAULT_ID}${count}`)) count++;
	found = `${VITE_DEFAULT_ID}${count}`;

	return found;
};

/**
 * Créé un nouveau tableau électrique
 * @param {string} name Nom du projet
 * @param {number} stepsPerRows Nombre de modules par rangée (13/18/24)
 * @param {number} rowsCount Nombre de rangées (1-15)
 * @param {number} height Hauteur d'une rangée (10-50 mm)
 * @param {number} stepSize Largeur des modules (17.5mm/18mm)
 * @param {boolean|null} printFirstpage Indique si la page de garde devra être imprimée. Null par défaut.
 * @param {object|null} infos Informations de la page de garde (defaultFirstpageOptions.infos). Null par défaut.
 * @param {object|null} views Informations relatives à l'affichage des éléments sur la page de garde (defaultFirstpageOptions.views). Null par défaut.
 * @returns Un object contenant la structure du tableau électrique et ses informations
 */
export const create = (
	name,
	stepsPerRows,
	rowsCount,
	height,
	stepSize,
	printFirstpage = null,
	infos = null,
	views = null,
) => {
	return autoCorrect({
		...defaultProject,
		prjid: generateUUID(),
		prjname: name,
		height,
		stepsPerRows,
		stepSize,
		rows: createNewRows(stepsPerRows, rowsCount),
		firstPageInfos: { ...infos },
		theme: themes.defaultTheme,
		printOptions: {
			...defaultPrintOptions,
			firstPage: printFirstpage ?? defaultPrintOptions.firstPage,
			pdfOptions: {
				...defaultPrintOptions.pdfOptions,
				firstPageView: { ...views },
			},
		},
	});
};

/**
 * Retourne un nouveau projet par défaut
 * @returns Nouveau projet avec les données par défaut
 */
export const newDefaultProject = () => {
	return create(
		VITE_DEFAULT_PROJECT_NAME,
		VITE_DEFAULT_STEPSPERROW,
		VITE_DEFAULT_ROWS,
		VITE_DEFAULT_ROWHEIGHT,
		VITE_DEFAULT_STEPSIZE,
	);
};

/**
 * Importe un projet, le contrôle et met à jour ses propriétés
 * @param {string|object} data Données du projet
 * @returns Données du projet importées
 */
export const load = (data) => {
	let swb = typeof data === "string" ? JSON.parse(data) : data;
	swb = autoUpdateProperties(swb);

	const _rows = swb.rows.map((r) => {
		return r.map((m) => {
			let nm = { ...m };

			// <=1.4.0 : remove old theme definitions
			if (nm.theme) delete nm.theme;

			// <=2.0.0 : add module default values fors schema definitions
			if (nm.icon) {
				const sic = swbIcons.filter((si) => si.filename === nm.icon);
				if (sic.length === 1) {
					if (!nm.coef) nm = { ...nm, coef: sic[0].coef };
				}
			}

			// <=2.0.3 : add half module size
			if (!nm.half) nm = { ...nm, half: "none" };

			// <=2.2.3 : add modtype and wire property
			if (!nm.modtype) nm = { ...nm, modtype: "" };
			if (!nm.wire) nm = { ...nm, wire: "" };

			// <=2.2.4 : add grp property
			if (!nm.grp) nm = { ...nm, grp: "" };

			// <=2.2.5 : add line property
			if (!nm.line) nm = { ...nm, line: "" };

			// <=2.2.6 : add partialKc property
			if (!nm.partialKc) nm = { ...nm, partialKc: false };

			// <=2.2.8 : add new properties
			if (!nm.onlyChilds) nm = { ...nm, onlyChilds: true };
			if (!nm.kcType) nm = { ...nm, kcType: "NO" };
			if (!nm.noAutoId) nm = { ...nm, noAutoId: false };
			if (!nm.kcOrder) nm = { ...nm, kcOrder: "after" };
			if (!nm.vref) nm = { ...nm, vref: VITE_VREF_230V };
			if (!nm.srcId) nm = { ...nm, srcId: "" };

			// <=2.2.9.3 : second pictogram (icon2)
			if (!nm.icon2) nm = { ...nm, icon2: null };

			return nm;
		});
	});
	swb = { ...swb, rows: _rows };

	return autoCorrect({ ...swb });
};

/**
 * Exporte un projet
 * @param {object} swb Données du projet
 * @returns Un object contenant les données du projet (switchboard), les données à exporter (data) et le nom du fichier (filename)
 */
export const save = (swb) => {
	const _swb = {
		...swb,
		prjversion: swb.prjversion ? parseInt(swb.prjversion, 10) + 1 : 1,
		appversion: pkg.version,
	};

	return {
		switchboard: _swb,
		data: JSON.stringify(_swb),
		//urldata: `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(_swb))}`,
		// PR 118 - https://github.com/pantaflex44/Tiquettes/pull/118
		// par Ordiris
		// filename: `${pkg.title} - ${sanitizeFileName(_swb.prjname ?? VITE_DEFAULT_PROJECT_NAME)} - v${_swb.prjversion}.json`,
		filename: `${pkg.title} - ${sanitizeFileName(_swb.prjname ?? VITE_DEFAULT_PROJECT_NAME)}.json`,
	};
};

/**
 * Prépare un projet pour l'impression en PDF via l'API de Tiquettes
 * @param {object} swb Données du projet
 * @returns Un objet contenant l'url de l'API toPDF (apiUrl) et les paramètres nécessaires (params)
 */
export const print = (swb, printOptionsEx = null) => {
	const po = printOptionsEx ?? swb.printOptions;

	const apiUrl = `${VITE_APP_API_URL}toPdf.php?lang=${po.lang}`;

	const params = {
		switchboard: JSON.stringify(swb),
		printOptions: JSON.stringify(po),
		tv: JSON.stringify(pkg.version),
		auto: po.pdfOptions.autoPrint ? "1" : "0",
		isDev: VITE_APP_MODE === "development" ? "1" : "0",
		schemaGridColor: Array.isArray(po.pdfOptions.schemaGridColor)
			? po.pdfOptions.schemaGridColor.join(",")
			: Object.values(po.pdfOptions.schemaGridColor).join(","),
		labelsCutLines: po.pdfOptions.labelsCutLines ? "1" : "0",
	};

	return {
		apiUrl,
		params,
	};
};
