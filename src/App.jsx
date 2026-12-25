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

import {
	Fragment,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import "./css/app.css";

import * as pkg from "../package.json" with { type: "json" };
import { statsPush } from "../public/api/stats.js";
import resizeIcon from "./assets/aspect-ratio.svg";
import resizeOffIcon from "./assets/aspect-ratio-off.svg";
import autosaveIcon from "./assets/autosave.svg";
import autosaveOffIcon from "./assets/autosave-off.svg";
import cancelIcon from "./assets/cancel.svg";
import caretDownIcon from "./assets/caret-down.svg";
import caretUpIcon from "./assets/caret-up.svg";
import createdIcon from "./assets/created.svg";
import exportProjectIcon from "./assets/download.svg";
import downloadIcon from "./assets/download.svg";
import fpsettingsIcon from "./assets/fp-settings.svg";
import infoIcon from "./assets/info.svg";
import info2Icon from "./assets/info2.svg";
import summaryIcon from "./assets/list.svg";
import monitorIcon from "./assets/monitor.svg";
import newProjectIcon from "./assets/new_project.svg";
import nomonitorIcon from "./assets/nomonitor.svg";
import numbersIcon from "./assets/numbers.svg";
import printProjectIcon from "./assets/printer.svg";
import projectIcon from "./assets/project.svg";
import schemaIcon from "./assets/schema.svg";
import themeSettingsIcon from "./assets/theme_settings.svg";
import updatedIcon from "./assets/updated.svg";
import versionIcon from "./assets/versions.svg";
import clearProjectIcon from "./assets/x.svg";
import ContentEditable from "./components/ContentEditable.jsx";
import Editor from "./components/Editor.jsx";
import FirstpageOptionsPopup from "./components/FirstpageSettingsPopup.jsx";
import LabelerPopup from "./components/LabelerPopup.jsx";
import LazyImage from "./components/LazyImage.jsx";
import NewProjectPopup from "./components/NewProjectPopup.jsx";
import Row from "./components/Row.jsx";
import SchemaTab from "./components/SchemaTab.jsx";
import SummaryTab from "./components/SummaryTab.jsx";
import ThemeEditorPopup from "./components/ThemeEditorPopup.jsx";
import WelcomePopup from "./components/WelcomePopup.jsx";
import useDropdownToolbarMenuPlacing from "./hooks/useDropdownToolbarMenuPlacing.jsx";
import labelersOptions from "./labelers_options.json" with { type: "json" };
import {
	VITE_ALLOWED_MODULES,
	VITE_APP_API_URL,
	VITE_APP_MODE,
	VITE_DEFAULT_PROJECT_NAME,
	VITE_DEFAULT_ROWHEIGHT,
	VITE_DEFAULT_ROWS,
	VITE_DEFAULT_STEPSIZE,
	VITE_DEFAULT_STEPSPERROW,
	VITE_HEIGHT_MAX,
	VITE_HEIGHT_MIN,
	VITE_ROWS_MAX,
	VITE_VREF_230V,
} from "./libs/config.js";
import * as modules from "./libs/modules.js";
import * as others from "./libs/others.js";
import * as projects from "./libs/projects.js";
import * as rows from "./libs/rows.js";
import * as sources from "./libs/sources.js";
import * as stats from "./libs/stats.js";
import * as themes from "./libs/themes.js";
import AlertContext from "./providers/AlertContext.jsx";
import ConfirmContext from "./providers/ConfirmContext.jsx";
import schemaFunctions from "./schema_functions.json" with { type: "json" };
import themesList from "./themes.json" with { type: "json" };

function App() {
	const importRef = useRef();
	const projectRef = useRef();
	const switchboardRef = useRef();
	const monitorRef = useRef(null);
	const labelerRef = useRef();

	const navRef = useRef();
	const printMenuRef = useRef();
	const exportMenuRef = useRef();

	const exportDropdownMenuPlacement = useDropdownToolbarMenuPlacing(
		navRef,
		exportMenuRef,
		320,
		50,
	);
	const printDropdownMenuPlacement = useDropdownToolbarMenuPlacing(
		navRef,
		printMenuRef,
		250,
		50,
	);

	const alertContext = useContext(AlertContext);
	const confirmContext = useContext(ConfirmContext);

	const [tab, setTab] = useState(1);
	const [editor, setEditor] = useState(null);
	const [monitorOpened, setMonitorOpened] = useState(false);
	const [welcome, setWelcome] = useState(false);
	const [themeEditor, setThemeEditor] = useState(false);
	const [freeSpaceMessage, setFreeSpaceMessage] = useState("");
	const [clipboard, setClipboard] = useState(null);
	const [subMenus, setSubMenus] = useState({
		printLabelsOpened: false,
		printSchemaOpened: false,
		printSummaryOpened: false,
	});
	const [uniqueChoices, setUniqueChoices] = useState([]);
	const [labelerOptionsRowsSelection, setLabelerOptionsRowsSelection] =
		useState(null);
	const [labelerOptionsPopup, setLabelerOptionsPopup] = useState(false);
	const [firstpageOptionsPopup, setFirstpageOptionsPopup] = useState(false);
	const [newProjectPopup, setNewProjectPopup] = useState(false);
	const [apiAvaillableLanguages, setApiAvaillableLanguages] = useState([]);

	const UIFrozen = useMemo(() => {
		return (
			clipboard !== null ||
			themeEditor ||
			welcome ||
			editor !== null ||
			firstpageOptionsPopup ||
			labelerOptionsPopup ||
			newProjectPopup
		);
	}, [
		clipboard,
		themeEditor,
		welcome,
		editor,
		firstpageOptionsPopup,
		labelerOptionsPopup,
		newProjectPopup,
	]);

	const getSavedAutoSave = () => {
		if (localStorage.getItem(`${pkg.name}_autoSave`)) {
			return localStorage.getItem(`${pkg.name}_autoSave`) === "true";
		}
		return false;
	};
	const [autoSave, setAutoSave] = useState(getSavedAutoSave());

	const getSavedPrintOptions = () => {
		const merge = (a, b) =>
			[a, b].reduce(
				(r, o) =>
					Object.entries(o).reduce(
						(q, [k, v]) => ({
							...q,
							[k]: v && typeof v === "object" ? merge(q[k] || {}, v) : v,
						}),
						r,
					),
				{},
			);

		let data = null;

		if (autoSave && localStorage.getItem(`${pkg.name}_printOptions`)) {
			data = localStorage.getItem(`${pkg.name}_printOptions`);
		} else if (sessionStorage.getItem(`${pkg.name}_printOptions`)) {
			data = sessionStorage.getItem(`${pkg.name}_printOptions`);
		}

		if (data) {
			return merge(projects.defaultPrintOptions, JSON.parse(data));
		}

		return { ...projects.defaultPrintOptions };
	};
	const [printOptions, setPrintOptions] = useState(getSavedPrintOptions());

	const _importPrintOptions = (po) => {
		try {
			if (typeof po !== "object") throw new Error();

			// setPrintOptions({ ...projects.defaultPrintOptions, ...po });
			// PR #118 https://github.com/pantaflex44/Tiquettes/pull/118/changes/e71df91477bbe5b14412dcf935ab6b72815f7387
			// par Ordiris (https://github.com/Ordiris)
			// options PDF manquantes dans un ancien projet : valeurs par défaut
			setPrintOptions({
				...projects.defaultPrintOptions,
				...po,
				pdfOptions: {
					...projects.defaultPrintOptions.pdfOptions,
					...(po.pdfOptions ?? {}),
				},
			});

			console.log("Imported project print options loaded.");
		} catch (_error) {
			setPrintOptions({ ...projects.defaultPrintOptions });

			console.log("No project print options to load or corrupted.");
		}
	};

	const getSavedAutoResize = () => {
		let data = null;

		if (autoSave && localStorage.getItem(`${pkg.name}_autoResize`)) {
			data = localStorage.getItem(`${pkg.name}_autoResize`);
		} else if (sessionStorage.getItem(`${pkg.name}_autoResize`)) {
			data = sessionStorage.getItem(`${pkg.name}_autoResize`);
		}

		if (data) {
			return sessionStorage.getItem(`${pkg.name}_autoResize`) === "true";
		}

		return false;
	};
	const [spaceSize, setSpaceSize] = useState("1152px");
	const [autoSpaceSize, setAutoSpaceSize] = useState(getSavedAutoResize());

	/*const createRow = useCallback(
		(steps, rowsCount) => projects.createNewRows(steps, rowsCount),
		[projects.defaultModule],
	);*/

	const setDocumentTitle = (title) => {
		const t = `${title} - ${pkg.title} ${pkg.version} pour tableaux et armoires électriques.`;
		document.title = t;
	};

	const scrollToProject = () => {
		projectRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "start",
			inline: "start",
		});
		//window.scrollTo(0, 0);
	};

	const reassignAllModules = (originalId, newId) => {
		setSwitchboard((old) => modules.replaceAllIDs(old, originalId, newId));
	};

	const reassignModules = () => {
		if (switchboard) {
			confirmContext.show(
				"Important",
				"Êtes-vous certain de vouloir ré-assigner automatiquement les identifiants de l'ensemble des modules définis? Cette action est irreversible.",
				[
					{ text: "Non", callback: null },
					{
						text: "Oui",
						callback: () => {
							setSwitchboard((old) => modules.autoReassign(old));
						},
						highlight: true,
					},
				],
			);
		}
	};

	const getSavedSwitchboard = () => {
		let saved = null;

		if (autoSave && localStorage.getItem(pkg.name)) {
			saved = localStorage.getItem(pkg.name);
		} else if (sessionStorage.getItem(pkg.name)) {
			saved = sessionStorage.getItem(pkg.name);
		}

		if (saved) {
			let swb = {
				...projects.defaultProject,
				...JSON.parse(saved),
			};
			swb = projects.autoUpdateProperties(swb);

			return modules.autoCorrect({ ...swb });
		}

		return { ...projects.defaultProject };
	};
	const [switchboard, setSwitchboard] = useState(getSavedSwitchboard());
	const [theme, setTheme] = useState(switchboard?.theme ?? themes.defaultTheme);

	const switchboardIsEmpty = useMemo(
		() => projects.isEmptySwitchboard(switchboard),
		[switchboard.rows],
	);

	const lastFreeId = useMemo(
		() => projects.getLastFreeID(switchboard),
		[switchboard.rows],
	);

	const createProject = (
		name,
		stepsPerRows,
		rowsCount,
		height,
		stepSize,
		views = null,
		infos = null,
		printFirstpage = null,
	) => {
		importRef.current.value = "";

		setClipboard(null);
		setUniqueChoices([]);

		setDocumentTitle(name);
		setTab(1);
		setSubMenus((old) => ({
			...old,
			printLabelsOpened: false,
			printSchemaOpened: false,
			printSummaryOpened: false,
		}));

		const newSwitchboard = projects.create(
			name,
			stepsPerRows,
			rowsCount,
			height,
			stepSize,
			printFirstpage,
			infos,
			views,
		);
		setTheme(newSwitchboard.theme);
		setPrintOptions(newSwitchboard.printOptions);
		setSwitchboard(() => newSwitchboard);

		scrollToProject();
	};

	const resetProject = () => {
		importRef.current.value = "";

		setUniqueChoices([]);
		setDocumentTitle(VITE_DEFAULT_PROJECT_NAME);
		setPrintOptions({ ...projects.defaultPrintOptions });
		setTheme(themes.defaultTheme);
		setSubMenus((old) => ({
			...old,
			printLabelsOpened: false,
			printSchemaOpened: false,
			printSummaryOpened: false,
		}));
		setFreeSpaceMessage("");

		localStorage.removeItem(pkg.name);
		localStorage.removeItem(`${pkg.name}_printOptions`);
		localStorage.removeItem(`${pkg.name}_autoSave`);
		localStorage.removeItem(`${pkg.name}_autoResize`);

		createProject(
			VITE_DEFAULT_PROJECT_NAME,
			VITE_DEFAULT_STEPSPERROW,
			VITE_DEFAULT_ROWS,
			VITE_DEFAULT_ROWHEIGHT,
			VITE_DEFAULT_STEPSIZE,
		);
	};

	const _importProject = (data) => {
		try {
			const swb = projects.load(data);

			setTheme(swb.theme);
			setSwitchboard(() => ({ ...swb }));

			setClipboard(null);
			setUniqueChoices([]);

			// since 2.2.8 : add print options import from project if exists, default properties if not
			_importPrintOptions(swb.printOptions);

			setTab(1);
			setSubMenus((old) => ({
				...old,
				printLabelsOpened: false,
				printSchemaOpened: false,
				printSummaryOpened: false,
			}));
			scrollToProject();

			statsPush("action", "import");

			return true;
		} catch (_err) {
			importRef.current.value = "";
			//alert("Impossible d'importer ce projet.");
			alertContext.show("alert", "Erreur", "Impossible d'importer ce projet.");

			return false;
		}
	};

	const importProjectChooseFile = () => {
		document.getElementById("importfile").click();
	};

	const importFromOutside = () => {
		let data = others.getUrlParam("data", "string", null);
		if (data !== null) {
			data = atob(data);
			_importProject(data);
		} else {
			//alert("Aucun projet à importer!");
			alertContext.show("alert", "Erreur", "Aucun projet à importer!");
		}
	};

	const projectImportMethod = (file) => {
		if (file) {
			const fileReader = new FileReader();
			fileReader.readAsText(file, "UTF-8");
			fileReader.onload = (e) => _importProject(e.target.result);
		} else {
			importRef.current.value = "";
			//alert("Aucun projet à importer!");
			alertContext.show("alert", "Erreur", "Aucun projet à importer!");
		}
	};

	const projectExportMethod = async () => {
		const prj = projects.save(switchboard);

		// PR 118 - https://github.com/pantaflex44/Tiquettes/pull/118
		// par Ordiris
		if (typeof window.showSaveFilePicker === "function") {
			// Chrome / Edge : fenêtre "Enregistrer sous" qui permet de remplacer le fichier existant
			try {
				const handle = await window.showSaveFilePicker({
					suggestedName: prj.filename,
					types: [
						{
							description: "Projet Tiquettes.fr",
							accept: { "application/json": [".json"] },
						},
					],
				});
				const writable = await handle.createWritable();
				await writable.write(prj.data);
				await writable.close();
			} catch (err) {
				if (err?.name === "AbortError") return; // annulé : pas de nouvelle révision
				//alert(`Impossible d'enregistrer le projet.\n${err?.message ?? err}`);
				alertContext.show(
					"alert",
					"Erreur",
					`Impossible d'enregistrer le projet.\n${err?.message ?? err}`,
				);
				return;
			}
		} else {
			const link = document.createElement("a");
			link.href = `data:text/json;charset=utf-8,${encodeURIComponent(prj.data)}`;
			link.download = prj.filename;
			link.click();
		}

		setSwitchboard(prj.switchboard);

		statsPush("action", "export");
	};

	const toLabeler = (model, options) => {
		const rowPositionMin = 1;
		const rowPositionMax = switchboard.rows.length;
		const selectedPositions = [];
		(labelerOptionsRowsSelection ?? `1-${rowPositionMax}`)
			.split(",")
			.map((p) => p.trim())
			.filter((p) => p !== "")
			.forEach((p) => {
				if (!p.includes("-")) {
					const v = parseInt(p, 10);
					if (!selectedPositions.includes(v)) selectedPositions.push(v);
				} else {
					const sp = p
						.split("-")
						.map((x) => parseInt(x.trim(), 10))
						.map((x) =>
							Number.isNaN(x)
								? rowPositionMax
								: x < rowPositionMin
									? rowPositionMin
									: Math.min(x, rowPositionMax),
						);

					const min = Math.min(...sp);
					const max = Math.max(...sp);

					let l = 0;
					if (min === max) {
						l = [min];
					} else {
						l = Array.from(
							{ length: max - min + 1 },
							(_v, k) => min - 1 + k + 1,
						);
					}

					l.forEach((vl) => {
						const v = parseInt(vl, 10);
						if (!selectedPositions.includes(v)) selectedPositions.push(v);
					});
				}
			});
		const uniqueSelectedPositions = Array.from(new Set(selectedPositions))
			.map((x) => x - 1) // to zero based index
			.sort((a, b) => a - b);

		let form = document.createElement("form");
		document.body.appendChild(form);
		form.style.display = "none";
		form.name = "toLabelerForm";
		form.method = "POST";
		form.action = `${VITE_APP_API_URL}toLabeler.php`;
		//form.target = '_blank';

		let params = Object.fromEntries(
			Object.entries({
				switchboard: { value: JSON.stringify(switchboard) },
				model: { value: model },
				options: { value: JSON.stringify(options) },
				selections: { value: JSON.stringify(uniqueSelectedPositions) },
				tv: { value: JSON.stringify(pkg.version) },
				isDev: {
					value: VITE_APP_MODE === "development" ? "1" : "0",
				},
			}).map(([key, value]) => {
				const i = document.createElement("input");
				i.type = "hidden";
				i.name = key;
				i.value = value.value;
				return [key, { ...value, input: form.appendChild(i) }];
			}),
		);

		form.submit();

		statsPush("action", "export_labellers");

		Object.entries(params).forEach(([_, value]) => {
			form.removeChild(value.input);
		});
		params = null;

		document.body.removeChild(form);
		form = null;
	};

	const printProjectMethod = () => {
		toPdf();

		const types = ["pdf"];
		if (printOptions.labels) types.push("print_labels");
		if (printOptions.schema) types.push("print_schema");
		if (printOptions.summary) types.push("print_summary");
		if (printOptions.modulelist) types.push("print_modulelist");
	};

	const toPdf = (withConfirm = true, printOptionsEx = null) => {
		const callback = () => {
			const po = printOptionsEx ?? printOptions;
			const printData = projects.print(switchboard, printOptionsEx);

			let form = document.createElement("form");
			document.body.appendChild(form);
			form.style.display = "none";
			form.name = "toPdfForm";
			form.method = "POST";
			form.action = printData.apiUrl;
			if (po.pdfOptions.openWindow) form.target = "_blank";

			let params = Object.fromEntries(
				Object.entries(printData.params).map(([key, value]) => {
					const i = document.createElement("input");
					i.type = "hidden";
					i.name = key;
					i.value = value;
					return [key, { value, input: form.appendChild(i) }];
				}),
			);

			form.submit();

			Object.entries(params).forEach(([_, value]) => {
				form.removeChild(value.input);
			});
			params = null;

			document.body.removeChild(form);
			form = null;

			statsPush("action", "print");
			stats.sendChoice(
				"theme",
				[`${switchboard.theme.group} - ${switchboard.theme.title}`],
				true,
				uniqueChoices,
				setUniqueChoices,
			);

			const sc = [];
			if (po.firstPage) sc.push("Page de garde");
			if (po.labels) sc.push("Etiquettes");
			if (po.summary) sc.push("Nomenclature");
			if (po.schema) sc.push("Schéma unifilaire");
			if (po.modulelist) sc.push("Liste des modules");
			stats.sendChoice("print", sc, false, uniqueChoices, setUniqueChoices);

			const sf = [];
			if (po.labels) sf.push(`Etiquettes : ${po.pdfOptions.labelsPrintFormat}`);
			if (po.summary)
				sf.push(`Nomenclature : ${po.pdfOptions.summaryPrintFormat}`);
			if (po.schema)
				sf.push(`Schema unifilaire : ${po.pdfOptions.schemaPrintFormat}`);
			stats.sendChoice(
				"print_format",
				sf,
				false,
				uniqueChoices,
				setUniqueChoices,
			);

			stats.sendChoice(
				"labels_module_height_mm",
				[switchboard.height],
				false,
				uniqueChoices,
				setUniqueChoices,
			);
			stats.sendChoice(
				"labels_module_width_mm",
				[switchboard.stepSize],
				false,
				uniqueChoices,
				setUniqueChoices,
			);
			stats.sendChoice(
				"labels_rows_length",
				[switchboard.stepsPerRows],
				false,
				uniqueChoices,
				setUniqueChoices,
			);
		};

		if (!withConfirm) {
			callback();
		} else {
			confirmContext.show(
				"ATTENTION",
				"Veuillez imprimer en 'Taille réelle' ou 'Echelle 100%'. Ne pas 'ajuster à la page' dans les paramètres d'impression sous peine de déformer vos étiquettes.",
				[
					{ text: "Annuler", callback: null, highlight: true },
					{ text: "J'ai compris", callback },
				],
				true,
			);
		}
	};

	const printProjectFromOutside = () => {
		let data = others.getUrlParam("data", "string", null);
		if (data !== null) {
			data = atob(data);
			_importProject(data);

			const lang = others.getUrlParam(
				"lng",
				"string",
				projects.defaultPrintOptions.lang,
			);
			const firstPage = others.getUrlParam(
				"fp",
				"boolean",
				projects.defaultPrintOptions.firstPage,
			);
			const freeModules = others.getUrlParam(
				"fm",
				"boolean",
				projects.defaultPrintOptions.freeModules,
			);
			const labels = others.getUrlParam(
				"vl",
				"boolean",
				projects.defaultPrintOptions.labels,
			);
			const schema = others.getUrlParam(
				"vh",
				"boolean",
				projects.defaultPrintOptions.schema,
			);
			const summary = others.getUrlParam(
				"vs",
				"boolean",
				projects.defaultPrintOptions.summary,
			);
			const modulelist = others.getUrlParam(
				"ml",
				"boolean",
				projects.defaultPrintOptions.modulelist,
			);
			const autoPrint = others.getUrlParam(
				"ap",
				"boolean",
				projects.defaultPrintOptions.pdfOptions.autoPrint,
			);
			const labelsCutLines = others.getUrlParam(
				"lcl",
				"boolean",
				projects.defaultPrintOptions.pdfOptions.labelsCutLines,
			);
			const printCurrents = others.getUrlParam(
				"pc",
				"boolean",
				projects.defaultPrintOptions.pdfOptions.printCurrents,
			);
			let labelsPrintFormat = others
				.getUrlParam(
					"lpf",
					"string",
					projects.defaultPrintOptions.pdfOptions.labelsPrintFormat,
				)
				.toUpperCase();
			if (labelsPrintFormat !== "A4" && labelsPrintFormat !== "A3")
				labelsPrintFormat = "A4";
			let schemaPrintFormat = others
				.getUrlParam(
					"hpf",
					"string",
					projects.defaultPrintOptions.pdfOptions.schemaPrintFormat,
				)
				.toUpperCase();
			if (schemaPrintFormat !== "A4" && schemaPrintFormat !== "A3")
				schemaPrintFormat = "A4";
			let summaryPrintFormat = others
				.getUrlParam(
					"spf",
					"string",
					projects.defaultPrintOptions.pdfOptions.summaryPrintFormat,
				)
				.toUpperCase();
			if (summaryPrintFormat !== "A4" && summaryPrintFormat !== "A3")
				summaryPrintFormat = "A4";

			toPdf(false, {
				...projects.defaultPrintOptions,
				lang,
				firstPage,
				freeModules,
				labels,
				schema,
				summary,
				modulelist,
				pdfOptions: {
					...projects.defaultPrintOptions.pdfOptions,
					autoPrint,
					labelsCutLines,
					labelsPrintFormat,
					openWindow: true,
					printCurrents,
					schemaPrintFormat,
					summaryPrintFormat,
				},
			});
		} else {
			//alert("Aucun projet valide à imprimer!");
			alertContext.show("alert", "Erreur", "Aucun projet valide à imprimer!");
		}
	};

	const moduleFocus = (rowPosition, modulePosition) => {
		const m = document.querySelector(
			`[data-id="${rowPosition}-${modulePosition}"]`,
		);
		if (m) {
			m.scrollIntoView({
				behavior: "smooth",
				block: "nearest",
				inline: "nearest",
			});
			m.focus();
		}
	};

	const replaceUrlHistory = () => {
		const newCurrentUrl = `${location.protocol}//${location.host}${location.pathname}`;
		window.history.replaceState({}, document.title, newCurrentUrl);
	};

	const updateTheme = (name) => {
		const selected = themes.findThemeByName(name);
		if (selected) {
			setTheme(selected);
			setSwitchboard((old) => modules.autoCorrect({ ...old, theme: selected }));
			setTab(1);
		}
	};

	const editModule = (
		rowIndex,
		moduleIndex,
		tabPage = "main",
		focus = null,
	) => {
		const focusedInputName = focus ?? "func";
		let currentModule = switchboard.rows[rowIndex][moduleIndex];

		// si le module à éditer n'a pas d'identifiant alors on lui donne le dernier identifiant libre
		let hasBlankId = false;
		if (!currentModule.id || currentModule.id.trim() === "") {
			currentModule = { ...currentModule, id: lastFreeId };
			hasBlankId = true;
		}

		// récupère le module précédent
		let pr = rowIndex;
		let pm = moduleIndex - 1;
		if (pm < 0) {
			pr -= 1;
			if (pr >= 0) {
				pm = switchboard.rows[pr].length - 1;
			}
		}
		let prevModule = null;
		if (pr >= 0 && pm >= 0) {
			prevModule = switchboard.rows[pr][pm];
		}

		// si le parent du module à éditer est inconnu, on propose celui du module précédent
		if (!currentModule.parentId) {
			currentModule = { ...currentModule, parentId: prevModule?.parentId };
		}

		// edition du module
		setEditor({
			rowIndex,
			moduleIndex,
			originalModule: { ...currentModule },
			currentModule,
			prevModule,
			theme,
			tabPage,
			focusedInputName,
			errors: [],
			hasBlankId,
			modulePosition: modules.getPositionById(switchboard, currentModule.id),
			parentModulePosition: modules.getPositionById(
				switchboard,
				currentModule.parentId,
			),
		});
	};

	const applyModuleEditor = (data) => {
		setEditor((old) => ({
			...old,
			errors: [],
		}));

		const id = data.currentModule.id.trim().toUpperCase();

		// PR 118 - https://github.com/pantaflex44/Tiquettes/pull/118
		// par Ordiris
		// const icon = data.currentModule.icon;
		const icon = data.currentModule.icon || data.currentModule.icon2 || null;
		const icon2 =
			data.currentModule.icon &&
			data.currentModule.icon2 !== data.currentModule.icon
				? (data.currentModule.icon2 ?? null)
				: null;

		const text = (data.currentModule.text ?? "")
			.trimRight()
			.replace(/ [ \r\n]+/gm, "\n");
		const desc = (data.currentModule.desc ?? "").trim();
		const parentId = (data.currentModule.parentId ?? "").trim();
		const associateId = (data.currentModule.associateId ?? "").trim();
		const srcId = (data.currentModule.srcId ?? "").trim();
		const kcId = (data.currentModule.kcId ?? "").trim();
		const kcType = (data.currentModule.kcType ?? "NO").trim();
		const kcOrder = (data.currentModule.kcOrder ?? "after").trim();
		const partialKc = data.currentModule.partialKc ?? false;
		const noAutoId = data.currentModule.noAutoId ?? false;
		const onlyChilds = data.currentModule.onlyChilds ?? true;
		const func = (data.currentModule.func ?? "").trim();
		const modtype = (data.currentModule.modtype ?? "").trim();

		const type = (
			schemaFunctions[data.currentModule.func]?.hasType
				? (data.currentModule.type ?? "")
				: ""
		).trim();
		const crb = (
			schemaFunctions[data.currentModule.func]?.hasCrb
				? (data.currentModule.crb ?? "")
				: ""
		).trim();
		const current = (
			schemaFunctions[data.currentModule.func]
				? (data.currentModule.current ?? "")
				: ""
		).trim();
		const sensibility = (
			schemaFunctions[data.currentModule.func]?.hasType
				? (data.currentModule.sensibility ?? "")
				: ""
		).trim();
		const coef = data.currentModule.coef ?? 0.5;
		const vref = (data.currentModule.vref ?? VITE_VREF_230V).trim();
		const pole = (
			schemaFunctions[data.currentModule.func]?.hasPole
				? (data.currentModule.pole ?? "")
				: ""
		).trim();
		const wire = (
			schemaFunctions[data.currentModule.func]?.hasWire
				? (data.currentModule.wire ?? "")
				: ""
		).trim();
		const grp = (data.currentModule.grp ?? "").trim();
		const line = (data.currentModule.line ?? "").trim();

		if (!/\w*/.test(id) || id === "") {
			setEditor((old) => ({
				...old,
				currentModule: { ...old.currentModule, id: "" },
				errors: [...old.errors, "Un identifiant valide est requis."],
			}));
			return;
		}

		if (!/\w*/.test(text)) {
			setEditor((old) => ({
				...old,
				currentModule: { ...old.currentModule, text: "" },
				errors: [...old.errors, "Une description valide est requise."],
			}));
			return;
		}

		if (!/\w*/.test(desc)) {
			setEditor((old) => ({
				...old,
				currentModule: { ...old.currentModule, desc: "" },
				errors: [...old.errors, "Une description valide est requise."],
			}));
			return;
		}

		const isEmpty = switchboardIsEmpty;

		// applique les modifications
		setSwitchboard((old) => {
			const rows = old.rows.map((row, i) => {
				if (i !== data.rowIndex) return row;

				return row.map((module, j) => {
					if (j !== data.moduleIndex) return module;

					return {
						...module,
						free: false,
						id,
						icon,
						icon2,
						text,
						desc,
						parentId,
						srcId,
						kcId,
						kcType,
						kcOrder,
						partialKc,
						onlyChilds,
						noAutoId,
						func,
						crb,
						modtype,
						type,
						current,
						sensibility,
						coef,
						pole,
						vref,
						wire,
						line,
						grp,
						associateId,
					};
				});
			});

			return modules.autoCorrect({ ...old, rows });
		});

		const span = data.currentModule.span ?? 1;
		const cMod = switchboard.rows[data.rowIndex][data.moduleIndex];
		if (span > cMod.span) {
			let l = span - cMod.span;
			while (l > 0) {
				setSwitchboard((old) =>
					modules.grow(old, data.rowIndex, data.moduleIndex),
				);
				l -= 1;
			}
		}
		if (span < cMod.span) {
			let l = cMod.span - span;
			while (l > 0) {
				setSwitchboard((old) =>
					modules.shrink(old, data.rowIndex, data.moduleIndex),
				);
				l -= 1;
			}
		}

		// ré-assigne automatiquement tous les identifiants parents et contacts concernés par la modification de l'identifiant du module en cours d'édition
		reassignAllModules(data.originalModule?.id, id);

		if (isEmpty) {
			statsPush("action", "create");
		}

		setEditor(null);
	};

	const openWelcome = () => {
		resetProject();
		setWelcome(true);
		replaceUrlHistory();
	};

	const handleScrollRight = () => {
		if (
			switchboardRef.current.scrollLeft + 10 <
			switchboardRef.current.scrollWidth
		) {
			switchboardRef.current.scrollLeft += 10;
		} else {
			switchboardRef.current.scrollLeft = switchboardRef.current.scrollWidth;
		}
	};

	const handleScrollLeft = () => {
		if (switchboardRef.current.scrollLeft - 10 > 0) {
			switchboardRef.current.scrollLeft -= 10;
		} else {
			switchboardRef.current.scrollLeft = 0;
		}
	};

	const handleModuleGrow = (rowIndex, moduleIndex) => {
		setSwitchboard((old) => modules.grow(old, rowIndex, moduleIndex));
		moduleFocus(rowIndex + 1, moduleIndex + 1);
	};

	const handleModuleShrink = (rowIndex, moduleIndex) => {
		setSwitchboard((old) => modules.shrink(old, rowIndex, moduleIndex));
		moduleFocus(rowIndex + 1, moduleIndex + 1);
	};

	const handleModuleClear = (
		rowIndex,
		moduleIndex,
		_module,
		noConfirm = false,
	) => {
		const callback = () => {
			setSwitchboard((old) => modules.clear(old, rowIndex, moduleIndex));
			moduleFocus(rowIndex + 1, moduleIndex + 1);
		};

		if (noConfirm) {
			callback();
		} else {
			confirmContext.show(
				"Important",
				"Êtes-vous certain de vouloir libérer ce module?",
				[
					{ text: "Non", callback: null, highlight: true },
					{ text: "Oui", callback },
				],
			);
		}
	};

	const handleModuleEdit = (rowIndex, moduleIndex) => {
		editModule(rowIndex, moduleIndex);
		moduleFocus(rowIndex + 1, moduleIndex + 1);
	};

	const handleModuleMoveLeft = (rowIndex, moduleIndex) => {
		setSwitchboard((old) => modules.moveOnLeft(old, rowIndex, moduleIndex));
		moduleFocus(rowIndex + 1, moduleIndex);
	};

	const handleModuleMoveRight = (rowIndex, moduleIndex) => {
		setSwitchboard((old) => modules.moveOnRight(old, rowIndex, moduleIndex));
		moduleFocus(rowIndex + 1, moduleIndex + 2);
	};

	const handleModuleCopyCut = (rowIndex, moduleIndex, mode) => {
		const row = switchboard.rows[rowIndex];
		const currentModule = row[moduleIndex];

		if (!currentModule.free) {
			setClipboard({ module: currentModule, mode });
		}
	};

	const handleModuleCopy = (rowIndex, moduleIndex) => {
		handleModuleCopyCut(rowIndex, moduleIndex, "copy");
	};

	const handleModuleCut = (rowIndex, moduleIndex) => {
		handleModuleCopyCut(rowIndex, moduleIndex, "cut");
	};

	const handleModulePaste = (rowIndex, moduleIndex) => {
		if (!clipboard || (clipboard?.mode !== "cut" && clipboard?.mode !== "copy"))
			return;

		setSwitchboard((old) => {
			const result = modules.copyTo(
				old,
				clipboard.module,
				rowIndex,
				moduleIndex,
				clipboard.mode === "cut",
			);
			if (result === false) return old;
			return result;
		});

		setClipboard(null);
	};

	const modulePasteAllowed = (rowIndex, moduleIndex) => {
		if (!clipboard || (clipboard?.mode !== "cut" && clipboard?.mode !== "copy"))
			return false;

		return modules.pasteAllowed(
			switchboard,
			clipboard.module,
			rowIndex,
			moduleIndex,
		);
	};

	const handleCancelPaste = () => {
		setClipboard(null);
	};

	const handleModuleSwitch = (rowIndex, moduleIndex) => {
		handleModuleCopyCut(rowIndex, moduleIndex, "switch");
	};

	const handleModuleSwitchAction = (rowIndex, moduleIndex) => {
		if (clipboard?.mode !== "switch") return;

		setSwitchboard((old) => {
			const result = modules.switchAction(
				old,
				clipboard.module,
				rowIndex,
				moduleIndex,
			);
			if (result === false) return old;
			return result;
		});

		setClipboard(null);
	};

	const moduleSwitchAllowed = (rowIndex, moduleIndex) => {
		if (clipboard?.mode !== "switch") return false;

		return modules.switchAllowed(
			switchboard,
			clipboard.module,
			rowIndex,
			moduleIndex,
		);
	};

	const handleModuleHalf = (rowIndex, moduleIndex, _item, mode) => {
		setSwitchboard((old) => modules.halve(old, rowIndex, moduleIndex, mode));
		moduleFocus(rowIndex + 1, moduleIndex + 2);
	};

	const moduleShrinkAllowed = (rowIndex, moduleIndex) => {
		return modules.shrinkAllowed(switchboard, rowIndex, moduleIndex);
	};

	const moduleGrowAllowed = (rowIndex, moduleIndex) => {
		return modules.growAllowed(switchboard, rowIndex, moduleIndex);
	};

	const moduleMoveLeftAllowed = (rowIndex, moduleIndex) => {
		return modules.moveLeftAllowed(switchboard, rowIndex, moduleIndex);
	};

	const moduleMoveRightAllowed = (rowIndex, moduleIndex) => {
		return modules.moveRightAllowed(switchboard, rowIndex, moduleIndex);
	};

	const handleRowAdd = (rowIndex) => {
		setSwitchboard((old) => {
			const result = rows.add(switchboard, rowIndex);
			if (result === false) {
				/*alert(
					`Impossible d'ajouter une nouvelle rangée.\nTaille maximum atteinte: ${VITE_ROWS_MAX} rangées`,
				);*/
				alertContext.show(
					"alert",
					"Erreur",
					`Impossible d'ajouter une nouvelle rangée.\nTaille maximum atteinte: ${VITE_ROWS_MAX} rangées`,
				);
				return old;
			}
			return result;
		});
	};

	const handleRowAddBefore = (rowIndex) => {
		handleRowAdd(rowIndex);
	};

	const handleRowAddAfter = (rowIndex) => {
		handleRowAdd(rowIndex + 1);
	};

	const handleRowDelete = (rowIndex) => {
		setSwitchboard((old) => rows.remove(old, rowIndex));
	};

	const handleRowMove = (rowIndex, toRowIndex) => {
		setSwitchboard((old) => rows.switchAction(old, rowIndex, toRowIndex));

		const e = document.getElementById(`row_${toRowIndex}`);
		if (e) {
			e.scrollIntoView({
				behavior: "smooth",
				block: "start",
				inline: "start",
			});
		}
	};

	const handleRowMoveUp = (rowIndex) => {
		if (rowIndex <= 0) return;

		handleRowMove(rowIndex, rowIndex - 1);
	};

	const handleRowMoveDown = (rowIndex) => {
		if (rows.isLast(switchboard, rowIndex)) return;

		handleRowMove(rowIndex, rowIndex + 1);
	};

	const handleRowRename = (rowIndex, newName) => {
		setSwitchboard((old) => rows.rename(old, rowIndex, newName));
	};

	const rowAddAllowed = () => {
		return rows.addAllowed(switchboard);
	};

	const rowDeleteAllowed = () => {
		return rows.removeAllowed(switchboard);
	};

	const printFreeModuleAllowed = () => {
		return printOptions.freeModules;
	};

	const monitor = useMemo(() => {
		if (!switchboard.switchboardMonitor) return {};

		let result = {};

		const used = switchboard.rows
			.map((row) =>
				row.filter((module) => !module.free).reduce((a, b) => a + b.span, 0),
			)
			.reduce((a, b) => a + b, 0);
		const total = switchboard.rows.length * switchboard.stepsPerRows;
		const percentFree = Math.round(100 - (used / total) * 100);

		setFreeSpaceMessage(
			`${used} module${used > 1 ? "s" : ""} occupé${used > 1 ? "s" : ""} sur ${total} disponible${used > 1 ? "s" : ""} (${percentFree}% libre)`,
		);

		const e_errors = (result.errors ?? []).Enveloppe ?? [];
		if (percentFree < 20) {
			const e_error = `La norme NFC 15-100 impose un minimum de 20% d'emplacements libres. Vous occupez ${used} module${used > 1 ? "s" : ""} sur ${total} disponible${used > 1 ? "s" : ""} (${percentFree}% libre).`;
			if (!e_errors.includes(e_error)) e_errors.push(e_error);
		}
		if (e_errors.length > 0)
			result = { ...result, errors: { ...result.errors, Enveloppe: e_errors } };

		return result;
	}, [switchboard.rows, switchboard.switchboardMonitor]);
	const monitorWarningsLength = useMemo(
		() => Object.values(monitor.errors ?? {}).flatMap((e) => e.flat()).length,
		[monitor],
	);

	useEffect(() => {
		setLabelerOptionsRowsSelection(
			(switchboard?.rows ?? []).length > 1
				? `1-${(switchboard?.rows ?? []).length}`
				: `${(switchboard?.rows ?? []).length}`,
		);
	}, [(switchboard?.rows ?? []).length]);

	useEffect(() => {
		let t = null;

		if (!projects.verifyVersion(switchboard)) {
			resetProject();

			if (t) clearTimeout(t);
			return;
		}

		setDocumentTitle(switchboard.prjname);

		t = setTimeout(() => {
			const savedProjectIsOutdated =
				sessionStorage.getItem(pkg.name) !== JSON.stringify(switchboard);
			if (savedProjectIsOutdated) {
				const updatedProject = {
					...switchboard,
					prjupdated: new Date(),
				};

				const prjStrProject = JSON.stringify(updatedProject);
				sessionStorage.setItem(pkg.name, prjStrProject);
				if (autoSave) {
					localStorage.setItem(pkg.name, prjStrProject);
				}

				setSwitchboard(updatedProject);
				setDocumentTitle(updatedProject.prjname);
			}

			const printOptionsIsOutdated =
				sessionStorage.getItem(`${pkg.name}_printOptions`) !==
				JSON.stringify(printOptions);
			if (printOptionsIsOutdated) {
				sessionStorage.setItem(
					`${pkg.name}_printOptions`,
					JSON.stringify(printOptions),
				);
				if (autoSave) {
					localStorage.setItem(
						`${pkg.name}_printOptions`,
						JSON.stringify(printOptions),
					);
				}
			}

			const labelersOptionsIsOutdated =
				sessionStorage.getItem(`${pkg.name}_labelersOptions`) !==
				JSON.stringify(labelersOptions);
			if (labelersOptionsIsOutdated) {
				sessionStorage.setItem(
					`${pkg.name}_labelersOptions`,
					JSON.stringify(labelersOptions),
				);
				if (autoSave) {
					localStorage.setItem(
						`${pkg.name}_labelersOptions`,
						JSON.stringify(labelersOptions),
					);
				}
			}
		}, 1000);

		return () => {
			if (t) clearTimeout(t);
		};
	}, [resetProject, switchboard, printOptions, labelersOptions]);

	useEffect(() => {
		if (window) {
			const ovf =
				editor ||
				labelerOptionsPopup ||
				firstpageOptionsPopup ||
				newProjectPopup
					? "hidden"
					: "auto";
			if (window.document.body.style.overflow !== ovf)
				window.document.body.style.overflow = ovf;
		}
	}, [editor, labelerOptionsPopup, firstpageOptionsPopup, newProjectPopup]);

	useEffect(() => {
		if (monitorOpened) monitorRef.current.focus();
	}, [monitorOpened]);

	useEffect(() => {
		if (!autoSpaceSize && spaceSize !== "1152px") {
			setSpaceSize("1152px");
		} else if (autoSpaceSize) {
			if (switchboard.stepsPerRows === 18 && spaceSize !== "1340px") {
				setSpaceSize("1340px");
			} else if (switchboard.stepsPerRows === 24 && spaceSize !== "1760px") {
				setSpaceSize("1760px");
			} else if (switchboard.stepsPerRows === 13 && spaceSize !== "1152px") {
				setSpaceSize("1152px");
			}
		}

		sessionStorage.setItem(
			`${pkg.name}_autoResize`,
			autoSpaceSize ? "true" : "false",
		);
		if (autoSave) {
			localStorage.setItem(
				`${pkg.name}_autoResize`,
				autoSpaceSize ? "true" : "false",
			);
		}
	}, [autoSpaceSize, switchboard.stepsPerRows]);

	useEffect(() => {
		localStorage.setItem(`${pkg.name}_autoSave`, autoSave ? "true" : "false");
	}, [autoSave]);

	useEffect(() => {
		const ctn = document.getElementById("content");
		if (ctn) {
			ctn.style.setProperty("--content-size", spaceSize);
		}
	}, [spaceSize]);

	useEffect(() => {
		const queryString = window.location.search;
		const urlParams = new URLSearchParams(queryString);

		const extraParams = {
			enjoy: () => openWelcome(),
			import: () => importFromOutside(),
			print: () => printProjectFromOutside(),
		};
		Object.keys(extraParams).every((param) => {
			if (urlParams.get(param) !== null) {
				extraParams[param]();
				return false;
			}
			return true;
		});

		fetch(`${VITE_APP_API_URL}i18n.php?api_availlable`, {
			method: "GET",
			headers: {
				Accept: "application/json",
			},
		})
			.then((response) => response.json())
			.then((data) => {
				if (Array.isArray(data)) {
					setApiAvaillableLanguages(data);
				} else {
					setApiAvaillableLanguages([]);
				}
			})
			.catch((error) => {
				console.error(error);
				setApiAvaillableLanguages([]);
			});
	}, []);

	useEffect(() => {
		if (
			JSON.stringify(printOptions) !== JSON.stringify(switchboard.printOptions)
		) {
			setSwitchboard((old) => ({ ...old, printOptions }));
		}
	}, [printOptions, switchboard.printOptions]);

	return (
		<div
			ref={projectRef}
			tabIndex={-1}
			onKeyUp={(e) => {
				if (e.key === "Escape") {
					setClipboard(null);
				}
			}}
		>
			{/** ----------------------------------------------------------- */}
			{/** TOOLBAR **/}
			{/** ----------------------------------------------------------- */}

			<nav
				ref={navRef}
				className={`button_group ${UIFrozen ? "disabled" : ""}`.trim()}
				style={{
					position: "sticky",
					top: "0.25rem",
					zIndex: 5000,
					boxSizing: "border-box",
				}}
			>
				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR PROJECTS **/}
				{/** ----------------------------------------------------------- */}

				<button
					type="button"
					className={`button_group-new_project active`.trim()}
					onClick={() => {
						setWelcome(true);
					}}
					title="Créer un nouveau projet"
				>
					<LazyImage
						src={newProjectIcon}
						width={16}
						height={16}
						alt={VITE_DEFAULT_PROJECT_NAME}
					/>
					<span className={"responsive"}>Projets...</span>
				</button>

				<div className="button_group-separator"></div>

				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR IMPORT **/}
				{/** ----------------------------------------------------------- */}

				<input
					id="importfile"
					ref={importRef}
					type="file"
					onChange={(e) => {
						if (e.target.files && e.target.files.length > 0)
							projectImportMethod(e.target.files[0]);
					}}
					style={{
						visibility: "hidden",
						position: "absolute",
						top: "0",
						left: "-500000px",
					}}
				/>

				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR EXPORTS **/}
				{/** ----------------------------------------------------------- */}

				<button
					type="button"
					ref={exportMenuRef}
					className="button_group-export_project dropdown_container"
					title="Exporter..."
				>
					<LazyImage
						src={exportProjectIcon}
						width={16}
						height={16}
						alt={"Exporter"}
					/>
					<span>Exporter</span>
					<div
						className="dropdown"
						style={{
							left: `${exportDropdownMenuPlacement[0]}px`,
							width: `${exportDropdownMenuPlacement[1]}px`,
						}}
					>
						<div className="dropdown_header">Exportation</div>

						{/** ----------------------------------------------------------- */}
						{/** PROJECT EXPORT **/}
						{/** ----------------------------------------------------------- */}

						<div className="dropdown_item_flex head">
							<div className="dropdown_item_flex_left">Projet complet</div>
							<div className="dropdown_item_flex_right">
								<div
									className="fakeButton discreet"
									style={{ marginBlock: "0" }}
									title="Exporter le projet"
									onClick={() => {
										projectExportMethod();
									}}
								>
									<LazyImage src={downloadIcon} width={16} height={16} />
								</div>
							</div>
						</div>

						{/** ----------------------------------------------------------- */}
						{/** LABELERS **/}
						{/** ----------------------------------------------------------- */}

						<div className="dropdown_header" style={{ marginTop: "1.5rem" }}>
							Étiqueteuses (βeta)
						</div>
						<div
							style={{ fontSize: "90%", color: "#777", marginBottom: "1rem" }}
						>
							<span>
								Exporter les rangées d'étiquettes au format compatible.
							</span>
						</div>
						<div
							className="dropdown_item_flex head"
							style={{ justifyContent: "space-between" }}
						>
							<div
								className="dropdown_item_flex_left"
								style={{ gap: "0.5rem" }}
							>
								<span style={{ fontSize: "100%" }}>Exporter les rangées:</span>
								<input
									type="text"
									name="labellersExportOptionsRowsSelection"
									id="labellersExportOptionsRowsSelection"
									ref={labelerRef}
									value={
										labelerOptionsRowsSelection ??
										`1-${(switchboard?.rows ?? []).length}`
									}
									onChange={(e) =>
										setLabelerOptionsRowsSelection(e.target.value)
									}
									placeholder="1,2,3-6"
									style={{
										width: "50px",
										height: "28px",
										marginLeft: "0.5rem",
										textAlign: "center",
										letterSpacing: "1px",
									}}
								/>
							</div>
							<div className="dropdown_item_flex_right">
								<div
									className="fakeButton discreet"
									style={{ flex: 1, marginBlock: "0" }}
									title="Exporter les étiquettes"
									onClick={() => setLabelerOptionsPopup(true)}
								>
									<LazyImage src={downloadIcon} width={16} height={16} />
								</div>
							</div>
						</div>
					</div>
				</button>

				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR PRINT **/}
				{/** ----------------------------------------------------------- */}

				<button
					type="button"
					ref={printMenuRef}
					className="button_group-print_project dropdown_container"
					title="Imprimer..."
					onMouseLeave={() => {
						printMenuRef.current.classList.remove("clicked");
					}}
					onBlur={() => {
						printMenuRef.current.classList.remove("clicked");
					}}
				>
					<LazyImage
						src={printProjectIcon}
						width={16}
						height={16}
						alt={"Imprimer"}
					/>
					<span>Imprimer...</span>
					<div
						className="dropdown"
						style={{
							left: `${printDropdownMenuPlacement[0]}px`,
							width: `${printDropdownMenuPlacement[1]}px`,
						}}
					>
						<div className="dropdown_header">Options</div>

						{/** ----------------------------------------------------------- */}
						{/** FIRSTPAGE **/}
						{/** ----------------------------------------------------------- */}

						<div
							className="dropdown_item head parent"
							title="Imprimer la page de garde"
						>
							<input
								id="print_firstPage"
								name="print_firstPage"
								type="checkbox"
								checked={printOptions.firstPage}
								onChange={(e) =>
									setPrintOptions((old) => ({
										...old,
										firstPage: e.target.checked,
									}))
								}
							/>
							<label htmlFor="print_firstPage">Page de garde</label>
							{printOptions.firstPage && (
								<LazyImage
									src={fpsettingsIcon}
									width={16}
									height={16}
									alt={"Paramètres"}
									title={"Paramètres de la page de garde"}
									onClick={() => setFirstpageOptionsPopup(true)}
								/>
							)}
						</div>

						{/** ----------------------------------------------------------- */}
						{/** LABELS **/}
						{/** ----------------------------------------------------------- */}

						<div
							className="dropdown_item head parent"
							title="Imprimer les étiquettes"
						>
							<input
								id="print_labels"
								name="print_labels"
								type="checkbox"
								checked={printOptions.labels}
								onChange={(e) =>
									setPrintOptions((old) => ({
										...old,
										labels: e.target.checked,
									}))
								}
							/>
							<label htmlFor="print_labels">Etiquettes</label>
							{printOptions.labels && (
								<LazyImage
									src={subMenus.printLabelsOpened ? caretUpIcon : caretDownIcon}
									width={16}
									height={16}
									alt={"Menu"}
									onClick={() =>
										setSubMenus((old) => ({
											...old,
											printLabelsOpened: !old.printLabelsOpened,
										}))
									}
								/>
							)}
						</div>
						{subMenus.printLabelsOpened && printOptions.labels && (
							<>
								<div className="dropdown_item" title="Format d'impression">
									<label htmlFor="print_labels_format" style={{ flex: 1 }}>
										Format d'impression :
									</label>
									<input
										id="print_labels_format_A4"
										name="print_labels_format_A4"
										type="radio"
										checked={printOptions.pdfOptions.labelsPrintFormat === "A4"}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													labelsPrintFormat: e.target.checked
														? "A4"
														: old.pdfOptions.labelsPrintFormat,
												},
											}))
										}
										disabled={!printOptions.labels}
									/>
									<label htmlFor="print_labels_format_A4" style={{ flex: 0 }}>
										A4
									</label>
									<input
										id="print_labels_format_A3"
										name="print_labels_format_A3"
										type="radio"
										checked={printOptions.pdfOptions.labelsPrintFormat === "A3"}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													labelsPrintFormat: e.target.checked
														? "A3"
														: old.pdfOptions.labelsPrintFormat,
												},
											}))
										}
										disabled={!printOptions.labels}
									/>
									<label htmlFor="print_labels_format_A3" style={{ flex: 0 }}>
										A3
									</label>
								</div>
								<div
									className="dropdown_item"
									title="Imprimer la décoration sur les emplacements libres de chaque rangée d'étiquettes"
								>
									<input
										id="print_free"
										name="print_free"
										type="checkbox"
										checked={printOptions.freeModules}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												freeModules: e.target.checked,
											}))
										}
										disabled={!printOptions.labels}
									/>
									<label htmlFor="print_free">
										Décorer les emplacements libres
									</label>
								</div>
								<div
									className="dropdown_item"
									title="Imprimer les lignes de coupe pour cisailles et massicots"
								>
									<input
										id="print_pdf_labelsCutLines"
										name="print_pdf_labelsCutLines"
										type="checkbox"
										checked={printOptions.pdfOptions.labelsCutLines !== false}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													labelsCutLines: e.target.checked,
												},
											}))
										}
										disabled={!printOptions.labels}
									/>
									<label htmlFor="print_pdf_labelsCutLines">
										Imprimer les lignes de coupe
									</label>
								</div>
								<div
									className="dropdown_item"
									style={{ marginBottom: "1em" }}
									title="Imprimer les calibres des modules pour aider à leurs mise en place (hors découpes)"
								>
									<input
										id="print_pdf_printCurrents"
										name="print_pdf_printCurrents"
										type="checkbox"
										checked={printOptions.pdfOptions.printCurrents}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													printCurrents: e.target.checked,
												},
											}))
										}
										disabled={!printOptions.labels}
									/>
									<label htmlFor="print_pdf_printCurrents">
										Indiquer le calibre sous chaque module pour aider à leur
										installation
									</label>
								</div>
							</>
						)}

						{/** ----------------------------------------------------------- */}
						{/** SCHEMA **/}
						{/** ----------------------------------------------------------- */}

						<div
							className="dropdown_item head parent"
							title="Imprimer le schéma unifilaire"
						>
							<input
								id="print_schema"
								name="print_schema"
								type="checkbox"
								checked={printOptions.schema}
								onChange={(e) =>
									setPrintOptions((old) => {
										const ret = {
											...old,
											schema: e.target.checked,
										};
										/*if (!ret.schema && !ret.summary) {
										ret = {
											...ret,
											firstPage: false
										}
									}*/
										return ret;
									})
								}
							/>
							<label htmlFor="print_schema">Schéma unifilaire</label>
							{printOptions.schema && (
								<LazyImage
									src={subMenus.printSchemaOpened ? caretUpIcon : caretDownIcon}
									width={16}
									height={16}
									alt={"Menu"}
									onClick={() =>
										setSubMenus((old) => ({
											...old,
											printSchemaOpened: !old.printSchemaOpened,
										}))
									}
								/>
							)}
						</div>
						{subMenus.printSchemaOpened && printOptions.schema && (
							<>
								<div className="dropdown_item" title="Format d'impression">
									<label htmlFor="print_schema_format" style={{ flex: 1 }}>
										Format d'impression :
									</label>
									<input
										id="print_schema_format_A4"
										name="print_schema_format_A4"
										type="radio"
										checked={printOptions.pdfOptions.schemaPrintFormat === "A4"}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													schemaPrintFormat: e.target.checked
														? "A4"
														: old.pdfOptions.schemaPrintFormat,
												},
											}))
										}
										disabled={!printOptions.schema}
									/>
									<label htmlFor="print_schema_format_A4" style={{ flex: 0 }}>
										A4
									</label>
									<input
										id="print_schema_format_A3"
										name="print_schema_format_A3"
										type="radio"
										checked={printOptions.pdfOptions.schemaPrintFormat === "A3"}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													schemaPrintFormat: e.target.checked
														? "A3"
														: old.pdfOptions.schemaPrintFormat,
												},
											}))
										}
										disabled={!printOptions.schema}
									/>
									<label htmlFor="print_schema_format_A3" style={{ flex: 0 }}>
										A3
									</label>
								</div>
								<div className="dropdown_item" title="Premier folio">
									<label htmlFor="print_schema_folio_start" style={{ flex: 1 }}>
										Numéro du premier Folio :
									</label>
									<input
										id="print_schema_folio_start"
										name="print_schema_folio_start"
										type="number"
										style={{ width: "40px" }}
										value={printOptions.pdfOptions.schemaFolioStart ?? 1}
										onChange={(e) =>
											setPrintOptions((old) => ({
												...old,
												pdfOptions: {
													...old.pdfOptions,
													schemaFolioStart: parseInt(e.target.value, 10) || 1,
												},
											}))
										}
										disabled={!printOptions.schema}
									/>
								</div>
							</>
						)}

						{/** ----------------------------------------------------------- */}
						{/** SUMMARY **/}
						{/** ----------------------------------------------------------- */}

						<div
							className="dropdown_item head parent"
							title="Imprimer la nomenclature"
						>
							<input
								id="print_summary"
								name="print_summary"
								type="checkbox"
								checked={printOptions.summary}
								onChange={(e) =>
									setPrintOptions((old) => {
										const ret = {
											...old,
											summary: e.target.checked,
										};
										/*if (!ret.schema && !ret.summary) {
										ret = {
											...ret,
											firstPage: false
										}
									}*/
										return ret;
									})
								}
							/>
							<label htmlFor="print_summary">Nomenclature</label>
							{printOptions.summary && (
								<LazyImage
									src={
										subMenus.printSummaryOpened ? caretUpIcon : caretDownIcon
									}
									width={16}
									height={16}
									alt={"Menu"}
									onClick={() =>
										setSubMenus((old) => ({
											...old,
											printSummaryOpened: !old.printSummaryOpened,
										}))
									}
								/>
							)}
						</div>
						{subMenus.printSummaryOpened && printOptions.summary && (
							<div className="dropdown_item" title="Format d'impression">
								<label htmlFor="print_summary_format" style={{ flex: 1 }}>
									Format d'impression :
								</label>
								<input
									id="print_summary_format_A4"
									name="print_summary_format_A4"
									type="radio"
									checked={printOptions.pdfOptions.summaryPrintFormat === "A4"}
									onChange={(e) =>
										setPrintOptions((old) => ({
											...old,
											pdfOptions: {
												...old.pdfOptions,
												summaryPrintFormat: e.target.checked
													? "A4"
													: old.pdfOptions.summaryPrintFormat,
											},
										}))
									}
									disabled={!printOptions.summary}
								/>
								<label htmlFor="print_summary_format_A4" style={{ flex: 0 }}>
									A4
								</label>
								<input
									id="print_summary_format_A3"
									name="print_summary_format_A3"
									type="radio"
									checked={printOptions.pdfOptions.summaryPrintFormat === "A3"}
									onChange={(e) =>
										setPrintOptions((old) => ({
											...old,
											pdfOptions: {
												...old.pdfOptions,
												summaryPrintFormat: e.target.checked
													? "A3"
													: old.pdfOptions.summaryPrintFormat,
											},
										}))
									}
									disabled={!printOptions.summary}
								/>
								<label htmlFor="print_summary_format_A3" style={{ flex: 0 }}>
									A3
								</label>
							</div>
						)}

						{/** ----------------------------------------------------------- */}
						{/** MODULE LIST **/}
						{/** ----------------------------------------------------------- */}

						<div
							className="dropdown_item head parent"
							title="Imprimer la liste des modules"
						>
							<input
								id="print_modulelist"
								name="print_modulelist"
								type="checkbox"
								checked={printOptions.modulelist}
								onChange={(e) =>
									setPrintOptions((old) => ({
										...old,
										modulelist: e.target.checked,
									}))
								}
							/>
							<label htmlFor="print_modulelist">Liste des modules</label>
						</div>

						{/** ----------------------------------------------------------- */}
						{/** OTHER PRINT OPTIONS **/}
						{/** ----------------------------------------------------------- */}

						<div className="dropdown_separator"></div>
						<div
							className="dropdown_item head"
							title="Ouvrir le document dans un nouvel onglet (désactiver cette option si votre navigateur Internet bloque toutes les fenètres popups)"
						>
							<input
								id="print_pdf_openWindow"
								name="print_pdf_openWindow"
								type="checkbox"
								checked={printOptions?.pdfOptions?.openWindow}
								onChange={(e) =>
									setPrintOptions((old) => ({
										...old,
										pdfOptions: {
											...old.pdfOptions,
											openWindow: e.target.checked,
										},
									}))
								}
							/>
							<label htmlFor="print_pdf_openWindow">
								Ouvrir le document dans un nouvel onglet
							</label>
						</div>
						<div
							className="dropdown_item head"
							title="Ouvrir automatiquement les propriétés d'impressions"
						>
							<input
								id="print_pdf_autoPrint"
								name="print_pdf_autoPrint"
								type="checkbox"
								checked={printOptions?.pdfOptions?.autoPrint}
								onChange={(e) =>
									setPrintOptions((old) => ({
										...old,
										pdfOptions: {
											...old.pdfOptions,
											autoPrint: e.target.checked,
										},
									}))
								}
							/>
							<label htmlFor="print_pdf_autoPrint">
								Ouvrir automatiquement les propriétés d&#39;impressions
							</label>
						</div>
						{Array.isArray(apiAvaillableLanguages) &&
							apiAvaillableLanguages.length > 0 && (
								<>
									<div className="dropdown_separator"></div>
									<div
										className="dropdown_item head"
										title="Traduire le projet imprimé"
									>
										<label style={{ fontWeight: 500 }} htmlFor="print_language">
											Le document doit être généré en:
										</label>
									</div>
									<div
										className="dropdown_item head"
										title="Traduire le projet imprimé"
									>
										<select
											style={{ width: "100%" }}
											name="print_language"
											id="print_language"
											value={printOptions?.lang ?? ""}
											onChange={(e) =>
												setPrintOptions((old) => ({
													...old,
													lang: e.target.value,
												}))
											}
											onFocus={() => {
												printMenuRef.current.classList.add("clicked");
											}}
										>
											{apiAvaillableLanguages.map((l) => (
												<option key={l.locale} value={l.locale}>
													{l.display.name}
												</option>
											))}
										</select>
									</div>
								</>
							)}

						{/** ----------------------------------------------------------- */}
						{/** PRINT BUTTON **/}
						{/** ----------------------------------------------------------- */}

						<div className="dropdown_footer">
							<div
								className="fakeButton"
								style={{ fontSize: "100%" }}
								title="Lancer l'impression"
								onClick={() => {
									printProjectMethod();
								}}
							>
								Lancer l&apos;impression...
							</div>
						</div>
					</div>
				</button>

				<div className="button_group-separator"></div>

				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR RESET **/}
				{/** ----------------------------------------------------------- */}

				<button
					type="button"
					className="button_group-clear_project"
					onClick={() => {
						confirmContext.show(
							"Important",
							"Êtes-vous certain de vouloir réinitialiser le projet?",
							[
								{ text: "Non", callback: null, highlight: true },
								{ text: "Oui", callback: () => resetProject() },
							],
						);
					}}
					title="Réinitialiser le projet"
				>
					<LazyImage
						src={clearProjectIcon}
						width={16}
						height={16}
						alt={"Réinitialiser"}
					/>
					<span>Réinitialiser</span>
				</button>

				<div className="button_group-separator"></div>

				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR AUTOSAVE **/}
				{/** ----------------------------------------------------------- */}

				<div
					className="button_group-separator"
					style={{ marginLeft: "auto" }}
				></div>

				<button
					type="button"
					className={`button_group-autosave end ${autoSave ? "checked" : ""}`}
					onClick={() => setAutoSave((old) => !old)}
					title="Conserver le projet et ses paramètres en mémoire du navigateur (auto-enregistrement)"
				>
					<LazyImage
						src={autoSave ? autosaveIcon : autosaveOffIcon}
						width={18}
						height={18}
						style={{ width: "18px", height: "18px" }}
						alt={
							"Conserver le projet et ses paramètres en mémoire du navigateur"
						}
					/>
				</button>

				{/** ----------------------------------------------------------- */}
				{/** TOOLBAR WORKBOX VIEW MODE **/}
				{/** ----------------------------------------------------------- */}

				<div className="button_group-separator"></div>
				<button
					type="button"
					className={`button_group-resize end ${autoSpaceSize ? "checked" : ""}`}
					onClick={() => setAutoSpaceSize((old) => !old)}
					title="Redimensionner automatiquement l'espace de travail"
				>
					<LazyImage
						src={autoSpaceSize ? resizeIcon : resizeOffIcon}
						width={18}
						height={18}
						style={{ width: "18px", height: "18px" }}
						alt={"Redimensionner automatiquement"}
					/>
				</button>
			</nav>

			{/** ----------------------------------------------------------- */}
			{/** SWITCHBOARD PROJECT TITLE **/}
			{/** ----------------------------------------------------------- */}

			<h3
				className={`${printOptions.labels ? "printable" : "notprintable"}`.trim()}
			>
				<LazyImage
					src={projectIcon}
					width={24}
					height={24}
					alt="Projet courant"
				/>
				<ContentEditable
					value={switchboard.prjname ?? VITE_DEFAULT_PROJECT_NAME}
					onChange={(value) => {
						let v = value.trim();
						if (v === "") v = VITE_DEFAULT_PROJECT_NAME;
						setSwitchboard((old) => ({
							...old,
							prjname: v,
						}));
					}}
					editableStyle={{
						fontSize: "1em",
						fontWeight: "bold",
						maxWidth: "100%",
					}}
					editable={!UIFrozen}
					className={"contentEditable"}
				/>
			</h3>

			{/** ----------------------------------------------------------- */}
			{/** SWITCHBOARD PROJECT DETAILS **/}
			{/** ----------------------------------------------------------- */}

			<ul className="project">
				<li title="Révision">
					<LazyImage src={versionIcon} alt="Révision" width={16} height={16} />
					<span>Révision {switchboard.prjversion ?? 1}</span>
				</li>
				<li title="Description">
					<LazyImage src={infoIcon} alt="Description" width={16} height={16} />
					<span>
						{(switchboard?.rows ?? []).length} x {switchboard.stepsPerRows}{" "}
						module
						{switchboard.stepsPerRows > 1 ? "s" : ""} / {switchboard.height}mm
					</span>
				</li>
				<li title="Date de création">
					<LazyImage
						src={createdIcon}
						alt="Date de création"
						width={16}
						height={16}
					/>
					<span>{(switchboard.prjcreated ?? new Date()).toLocaleString()}</span>
				</li>
				<li title="Date de modification">
					<LazyImage
						src={updatedIcon}
						alt="Date de modification"
						width={16}
						height={16}
					/>
					<span>{(switchboard.prjupdated ?? new Date()).toLocaleString()}</span>
				</li>
			</ul>

			{/** ----------------------------------------------------------- */}
			{/** TABPAGES SELECTOR **/}
			{/** ----------------------------------------------------------- */}

			<nav className={`tabPages ${UIFrozen ? "disabled" : ""}`.trim()}>
				<div
					className={`tabPages_page ${tab === 1 ? "selected" : ""}`.trim()}
					onClick={() => setTab(1)}
				>
					<LazyImage
						src={projectIcon}
						width={20}
						height={20}
						alt="Etiquettes"
					/>
					<span>Etiquettes</span>
				</div>

				<div
					className={`tabPages_page ${tab === 2 ? "selected" : ""}`.trim()}
					onClick={() => setTab(2)}
				>
					<LazyImage
						src={schemaIcon}
						width={20}
						height={20}
						alt="Schéma unifilaire"
					/>
					<span>Schéma</span>
				</div>

				<div
					className={`tabPages_page ${tab === 3 ? "selected" : ""}`.trim()}
					onClick={() => setTab(3)}
				>
					<LazyImage
						src={summaryIcon}
						width={20}
						height={20}
						alt="Nomenclature"
					/>
					<span>Nomenclature</span>
				</div>
			</nav>

			{/** ----------------------------------------------------------- */}
			{/** SWITCHBOARD TAB **/}
			{/** ----------------------------------------------------------- */}

			<div
				ref={switchboardRef}
				className={`switchboard ${tab === 1 ? "selected" : ""} ${printOptions.labels ? "printable" : "notprintable"}`.trim()}
				title={freeSpaceMessage}
			>
				<div className="tabPageBand notprintable">
					<div className="tabPageBandGroup">
						<div className="tabPageBandCol">
							<span style={{ fontSize: "smaller", lineHeight: 1.2 }}>
								Thème
								<br />
								courant:
							</span>
						</div>
						<div className="tabPageBandCol">
							<select
								id="switchboardThemeChoice"
								value={theme?.name ?? themes.defaultTheme ?? ""}
								onChange={(e) => {
									updateTheme(e.target.value);
								}}
								disabled={UIFrozen}
							>
								{/*Object.entries(
									Object.groupBy(themesList, ({ group }) => group),
								).map((e) => {
									const g = e[0];
									const l = e[1];
									return (
										<Fragment key={`themes_${g}`}>
											<option key={`group_${g}`} id={`group_${g}`} disabled>
												- {g} -
											</option>
											{l.map((t) => (
												<option
													key={`theme_${t.name}`}
													id={`theme_${t.name}`}
													value={t.name}
												>
													({g}) {t.title}
												</option>
											))}
										</Fragment>
									);
								})*/}
								{Object.entries(
									themesList.reduce((acc, theme) => {
										const { group } = theme;
										if (!acc[group]) {
											acc[group] = [];
										}
										acc[group].push(theme);
										return acc;
									}, {}),
								).map((e) => {
									const g = e[0];
									const l = e[1];
									return (
										<Fragment key={`themes_${g}`}>
											<option key={`group_${g}`} id={`group_${g}`} disabled>
												- {g} -
											</option>
											{l.map((t) => (
												<option
													key={`theme_${t.name}`}
													id={`theme_${t.name}`}
													value={t.name}
												>
													({g}) {t.title}
												</option>
											))}
										</Fragment>
									);
								})}
							</select>
							{(theme?.name ?? "").startsWith("custom") && theme?.data && (
								<button
									id="switchboardThemeEdit"
									type="button"
									style={{ height: "34px" }}
									title="Modifier le thème."
									onClick={() => {
										setThemeEditor(true);
									}}
									disabled={UIFrozen}
								>
									<LazyImage
										src={themeSettingsIcon}
										alt="Modifier le thème."
										width={22}
										height={22}
									/>
								</button>
							)}
						</div>
					</div>

					<div className="tabPageBandGroup">
						<div className="tabPageBandCol">
							<span
								style={{
									fontSize: "smaller",
									lineHeight: 1.2,
								}}
							>
								Modules
								<br />
								par rangée:
							</span>
						</div>
						<div className="tabPageBandCol">
							<select
								id="switchboardPerRowsChoice"
								value={
									switchboard.stepsPerRows ?? VITE_DEFAULT_STEPSPERROW ?? ""
								}
								onChange={(e) => {
									const v = parseInt(e.target.value, 10);
									if (!VITE_ALLOWED_MODULES.includes(v)) return;
									if (v === switchboard.stepsPerRows) return;

									setSwitchboard((old) => ({
										...old,
										...rows.resize(switchboard, v),
									}));
								}}
								style={{
									maxWidth: "100%",
									width: "max-content",
									overflowX: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis",
								}}
								disabled={UIFrozen}
								title={
									"Tailles disponibles et adaptées pour la configuration actuelle de votre projet."
								}
							>
								{VITE_ALLOWED_MODULES.sort((a, b) => a - b).map((am, i) => (
									<option
										key={`am_${i}`}
										disabled={!rows.sizeAllowed(switchboard, am)}
									>
										{am}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className="tabPageBandGroup">
						<div className="tabPageBandCol">
							<span
								style={{
									fontSize: "smaller",
									lineHeight: 1.2,
								}}
							>
								Hauteur des
								<br />
								étiquettes:
							</span>
						</div>
						<div className="tabPageBandCol">
							<input
								id="switchboardHeightChoice"
								type="range"
								min={VITE_HEIGHT_MIN}
								max={VITE_HEIGHT_MAX}
								step={1}
								style={{ width: "100px" }}
								value={switchboard.height}
								onChange={(e) => {
									const value = parseInt(e.target.value, 10);
									if (value >= VITE_HEIGHT_MIN)
										setSwitchboard((old) => ({ ...old, height: value }));
								}}
								disabled={UIFrozen}
								className={UIFrozen ? "disabled" : ""}
							/>
						</div>
						<div className="tabPageBandCol">
							<span>{switchboard.height}mm</span>
						</div>
					</div>

					<div className="tabPageBandGroup">
						<div className="tabPageBandCol">
							<span
								style={{
									fontSize: "smaller",
									lineHeight: 1.2,
								}}
							>
								Largeur des
								<br />
								étiquettes:
							</span>
						</div>
						<div className="tabPageBandCol">
							<select
								id="switchboardStepSizeChoice"
								value={switchboard.stepSize ?? VITE_DEFAULT_STEPSIZE ?? ""}
								onChange={(e) => {
									const value = parseFloat(e.target.value);
									if (value === 17.5 || value === 18)
										setSwitchboard((old) => ({
											...old,
											stepSize: value,
										}));
								}}
								style={{
									maxWidth: "100%",
									width: "max-content",
									overflowX: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis",
								}}
								disabled={UIFrozen}
							>
								<option>17.5</option>
								<option>18</option>
							</select>
						</div>
						<div className="tabPageBandCol">
							<span>mm</span>
						</div>
					</div>

					<div className="tabPageBandNL"></div>

					<div className="tabPageBandGroup">
						<div className="tabPageBandCol">
							<button
								id="switchboardReassignModules"
								type="button"
								style={{ height: "34px" }}
								title="Ré-assigner automatiquement les identifiants des modules de l'ensemble du projet."
								onClick={() => reassignModules()}
								disabled={UIFrozen}
							>
								<LazyImage
									src={numbersIcon}
									alt="Ré-assigner automatiquement les identifiants"
									width={22}
									height={22}
								/>
							</button>
						</div>
						<div className="tabPageBandCol">
							<input
								type="checkbox"
								name="switchboardMonitorChoice"
								id="switchboardMonitorChoice"
								checked={switchboard.switchboardMonitor}
								onChange={() =>
									setSwitchboard((old) => ({
										...old,
										switchboardMonitor: !old.switchboardMonitor,
									}))
								}
								disabled={UIFrozen}
							/>
							<label
								htmlFor="switchboardMonitorChoice"
								title="Conseils et Surveillance (NFC 15-100)"
								className={`${monitor.errors ? "error" : ""}`}
							>
								<LazyImage
									src={
										switchboard.switchboardMonitor ? monitorIcon : nomonitorIcon
									}
									alt="Conseils et Surveillance (NFC 15-100)"
									width={24}
									height={24}
								/>
							</label>
						</div>
						{switchboard.switchboardMonitor && (
							<div className="tabPageBandCol">
								{monitorWarningsLength > 0 ? (
									<>
										<span>{`${monitorWarningsLength} erreur${monitorWarningsLength > 1 ? "s" : ""} détectée${monitorWarningsLength > 1 ? "s" : ""}.`}</span>

										<LazyImage
											src={info2Icon}
											alt="Détails des erreurs"
											title="Détails des erreurs"
											width={16}
											height={16}
											style={{ cursor: "pointer", padding: "4px" }}
											onClick={() => setMonitorOpened((old) => !old)}
										/>
									</>
								) : (
									<span>Aucune erreur détectée.</span>
								)}
							</div>
						)}
					</div>
				</div>

				{switchboard.switchboardMonitor && monitorOpened && monitor.errors && (
					<div
						className="tabPageBand notprintable errors"
						ref={monitorRef}
						tabIndex={-1}
						onBlur={() => setMonitorOpened(false)}
					>
						<div
							className="closeButton"
							title={"Fermer"}
							onClick={() => setMonitorOpened(false)}
						>
							<LazyImage
								src={cancelIcon}
								width={24}
								height={24}
								alt={"Fermer"}
							/>
						</div>
						<div
							className="tabPageBandCol"
							style={{
								height: "max-content",
								minHeight: "max-content",
								maxHeight: "max-content",
							}}
						>
							<ul>
								{Object.entries(monitor.errors ?? {}).map(([id, errors], i) => (
									<li key={i} className="tabPageErrors">
										<div>{id}:</div>
										<ul>
											{errors.map((error, j) => (
												<li key={j} className="tabPageError">
													<LazyImage
														src={`${import.meta.env.BASE_URL}schema_warning.svg`}
														alt="Erreurs"
														width={16}
														height={16}
													/>
													<span>{error}</span>
												</li>
											))}
										</ul>
									</li>
								))}
							</ul>
						</div>
					</div>
				)}

				{(switchboard?.rows ?? []).map((row, i) => (
					<Row
						key={i}
						switchboard={switchboard}
						rowIndex={i}
						rowPosition={i + 1}
						items={row.map((m) => ({ ...projects.defaultModule, ...m }))}
						stepsPerRows={switchboard.stepsPerRows}
						theme={theme}
						clipboard={clipboard}
						style={{
							"--w": `${switchboard.stepsPerRows * switchboard.stepSize}mm`,
							"--h": `calc(${switchboard.height}mm + 1mm)`, // 30mm -> 117.16px
							"--c": switchboard.stepsPerRows,
							"--sw": `calc(${switchboard.stepSize}mm + 1px)`, // 18mm -> 70.03px
						}}
						onScrollLeft={() => handleScrollLeft()}
						onScrollRight={() => handleScrollRight()}
						onModuleGrow={(moduleIndex, item, moduleRef) =>
							handleModuleGrow(i, moduleIndex, item, moduleRef)
						}
						onModuleShrink={(moduleIndex, item, moduleRef) =>
							handleModuleShrink(i, moduleIndex, item, moduleRef)
						}
						onModuleClear={(moduleIndex, item) =>
							handleModuleClear(i, moduleIndex, item)
						}
						onModuleEdit={(moduleIndex, item) =>
							handleModuleEdit(i, moduleIndex, item)
						}
						onModuleCopy={(moduleIndex, item) =>
							handleModuleCopy(i, moduleIndex, item)
						}
						onModuleCut={(moduleIndex, item) =>
							handleModuleCut(i, moduleIndex, item)
						}
						onModulePaste={(moduleIndex, item) =>
							handleModulePaste(i, moduleIndex, item)
						}
						onModuleCancelPaste={() => handleCancelPaste()}
						modulePasteAllowed={(moduleIndex, item) =>
							modulePasteAllowed(i, moduleIndex, item)
						}
						hasClipboard={clipboard !== null}
						onModuleSwitch={(moduleIndex, item) =>
							handleModuleSwitch(i, moduleIndex, item)
						}
						onModuleSwitchAction={(moduleIndex, item) =>
							handleModuleSwitchAction(i, moduleIndex, item)
						}
						moduleSwitchAllowed={(moduleIndex, item) =>
							moduleSwitchAllowed(i, moduleIndex, item)
						}
						onModuleMoveLeft={(moduleIndex, item, moduleRef) =>
							handleModuleMoveLeft(i, moduleIndex, item, moduleRef)
						}
						onModuleMoveRight={(moduleIndex, item, moduleRef) =>
							handleModuleMoveRight(i, moduleIndex, item, moduleRef)
						}
						onModuleHalf={(moduleIndex, item, mode) =>
							handleModuleHalf(i, moduleIndex, item, mode)
						}
						moduleShrinkAllowed={(moduleIndex, item) =>
							moduleShrinkAllowed(i, moduleIndex, item)
						}
						moduleGrowAllowed={(moduleIndex, item) =>
							moduleGrowAllowed(i, moduleIndex, item)
						}
						moduleMoveLeftAllowed={(moduleIndex, item) =>
							moduleMoveLeftAllowed(i, moduleIndex, item)
						}
						moduleMoveRightAllowed={(moduleIndex, item) =>
							moduleMoveRightAllowed(i, moduleIndex, item)
						}
						onRowAddAfter={(rowIndex) => handleRowAddAfter(rowIndex)}
						onRowAddBefore={(rowIndex) => handleRowAddBefore(rowIndex)}
						onRowDelete={(rowIndex) => handleRowDelete(rowIndex)}
						onRowMoveUp={(rowIndex) => handleRowMoveUp(rowIndex)}
						onRowMoveDown={(rowIndex) => handleRowMoveDown(rowIndex)}
						rowName={(switchboard.rowNames ?? [])[i] ?? ""}
						onRowRename={(rowIndex, name) => handleRowRename(rowIndex, name)}
						rowAddAllowed={() => rowAddAllowed()}
						rowDeleteAllowed={() => rowDeleteAllowed()}
						isLastRow={rows.isLast(switchboard, i)}
						isFirstRow={i === 0}
						printFreeModuleAllowed={() => printFreeModuleAllowed()}
						onEditSymbol={(moduleIndex) => editModule(i, moduleIndex, "schema")}
					/>
				))}
			</div>

			{/** ----------------------------------------------------------- */}
			{/** SCHEMA TAB **/}
			{/** ----------------------------------------------------------- */}

			<SchemaTab
				tab={tab}
				switchboard={switchboard}
				setSwitchboard={setSwitchboard}
				printOptions={printOptions}
				reassignModules={reassignModules}
				schemaFunctions={schemaFunctions}
				onEditSymbol={(rowIndex, moduleIndex) =>
					editModule(rowIndex, moduleIndex, "schema")
				}
				onSourceDelete={(sourcesId) => sources.remove(switchboard, sourcesId)}
			/>

			{/** ----------------------------------------------------------- */}
			{/** SUMMARY TAB **/}
			{/** ----------------------------------------------------------- */}

			<SummaryTab
				tab={tab}
				switchboard={switchboard}
				setSwitchboard={setSwitchboard}
				printOptions={printOptions}
				reassignModules={reassignModules}
				onEdit={(rowIndex, moduleIndex, tab, focus) =>
					editModule(rowIndex, moduleIndex, tab, focus)
				}
			/>

			{/** ----------------------------------------------------------- */}
			{/** POPUPS **/}
			{/** ----------------------------------------------------------- */}

			{editor && (
				<Editor
					theme={theme}
					switchboard={switchboard}
					stepSize={switchboard.stepSize}
					editor={editor}
					onSetEditor={setEditor}
					onApplyModuleEditor={applyModuleEditor}
					onHandleModuleClear={handleModuleClear}
				/>
			)}

			{newProjectPopup && (
				<NewProjectPopup
					onCancel={() => setNewProjectPopup(false)}
					onApply={(properties) => {
						const printFirstpage =
							(properties.infos.from.name ||
								properties.infos.from.siret ||
								properties.infos.from.postalAddress ||
								properties.infos.from.email ||
								properties.infos.from.phone ||
								properties.infos.to.name ||
								properties.infos.to.postalAddress ||
								properties.infos.to.email ||
								properties.infos.to.phone) !== null;

						createProject(
							properties.name,
							properties.stepsPerRows,
							properties.rowsCount,
							properties.height,
							properties.stepSize,
							properties.views,
							properties.infos,
							printFirstpage,
						);
						setNewProjectPopup(false);
					}}
					defaultFirstpageOptions={projects.defaultFirstpageOptions}
				/>
			)}

			{welcome && (
				<WelcomePopup
					onCancel={() => setWelcome(false)}
					onNewProject={() => {
						setNewProjectPopup(true);
						setWelcome(false);
					}}
					onNewQuickProject={() => {
						resetProject();
						setWelcome(false);
					}}
					onImportProject={() => {
						importProjectChooseFile();
						setWelcome(false);
					}}
				/>
			)}

			{themeEditor && (
				<ThemeEditorPopup
					switchboard={switchboard}
					stepSize={switchboard.stepSize}
					heightMin={VITE_HEIGHT_MIN}
					heightMax={VITE_HEIGHT_MAX}
					theme={theme}
					onCancel={() => setThemeEditor(false)}
					onApply={(editedTheme) => {
						setTheme(editedTheme);
						setSwitchboard((old) =>
							modules.autoCorrect({ ...old, theme: editedTheme }),
						);
						setThemeEditor(false);
					}}
				/>
			)}

			{labelerOptionsPopup && (
				<LabelerPopup
					switchboard={switchboard}
					onApply={(model, options) => {
						toLabeler(model, options);
						setLabelerOptionsPopup(false);
					}}
					onCancel={() => setLabelerOptionsPopup(false)}
				/>
			)}

			{firstpageOptionsPopup && (
				<FirstpageOptionsPopup
					withPreview={true}
					withViewSelector={true}
					defaultFirstpageOptions={projects.defaultFirstpageOptions}
					switchboard={switchboard}
					printOptions={printOptions}
					onApply={(options) => {
						setSwitchboard((old) => ({
							...old,
							firstPageInfos: { ...options.infos },
						}));

						setPrintOptions((old) => ({
							...old,
							pdfOptions: {
								...old.pdfOptions,
								firstPageView: options.views,
							},
						}));

						printMenuRef.current.classList.add("clicked");
						printMenuRef.current.focus();
						setFirstpageOptionsPopup(false);
					}}
					onCancel={() => {
						printMenuRef.current.classList.add("clicked");
						printMenuRef.current.focus();
						setFirstpageOptionsPopup(false);
					}}
				/>
			)}
		</div>
	);
}

export default App;
