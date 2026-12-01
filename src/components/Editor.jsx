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

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import assignIdIcon from "../assets/assign-number.svg";
import editIcon from "../assets/edit.svg";
import numberAutoIcon from "../assets/numbers_auto.svg";
import numberManIcon from "../assets/numbers_man.svg";
import switchboardIcon from "../assets/project.svg";
import schemaIcon from "../assets/schema.svg";
import { VITE_DEFAULT_ID } from "../libs/config.js";
//import useKeyPress from "../hooks/useKeyPress.jsx";
import { polesCounter } from "../others/functions.js";
import schemaFunctions from "../schema_functions.json";
import EditorAssociateAccessories from "./EditorAssociateAccessories.jsx";
import EditorContactAsservSelector from "./EditorContactAsservSelector.jsx";
import EditorContactTypeSelector from "./EditorContactTypeSelector.jsx";
import EditorCrbSelector from "./EditorCrbSelector.jsx";
import EditorCurrentSelector from "./EditorCurrentSelector.jsx";
import EditorFunctionSelector from "./EditorFunctionSelector.jsx";
import EditorLineSelector from "./EditorLineSelector.jsx";
import EditorMultiContactSelector from "./EditorMultiContactSelector.jsx";
import EditorParallelSelector from "./EditorParallelSelector.jsx";
import EditorParentSelector from "./EditorParentSelector.jsx";
import EditorPoleSelector from "./EditorPoleSelector.jsx";
import EditorSensibilitySelector from "./EditorSensibilitySelector.jsx";
import EditorTypeSelector from "./EditorTypeSelector.jsx";
import EditorWireSelector from "./EditorWireSelector.jsx";
import GroupColorSelector from "./GroupColorSelector.jsx";
import LazyImage from "./LazyImage.jsx";
import Module from "./Module.jsx";
import Popup from "./Popup.jsx";
import SchemaSymbol from "./SchemaSymbol.jsx";

const IconSelector = lazy(() => import("./IconSelector.jsx"));

export default function Editor({
	theme,
	switchboard,
	stepSize,

	getFilteredModulesBySchemaFuncs,
	getModuleById,

	editor,
	onSetEditor,

	onApplyModuleEditor,
	onHandleModuleClear,

	hasBlankId = false,
}) {
	const [ed, setEd] = useState(editor);
	const [isCustomFunction, setIsCustomFunction] = useState(false);
	const [internalPopupOpened, setInternalPopupOpened] = useState(false);
	const [noEnterKeyPressAllowed, setNoEnterKeyPressAllowed] = useState(false);

	const [editorTab, setEditorTab] = useState(ed?.tabPage ?? "main");
	/*const prevModule = useMemo(
		() => getModuleById(ed?.prevModule?.id),
		[ed?.prevModule?.id],
	);*/

	const moduleIsTri = useMemo(
		() =>
			ed.currentModule &&
			schemaFunctions[ed.currentModule.func]?.hasPole &&
			(ed.currentModule.pole === "3P+N" || ed.currentModule.pole === "4P"),
		[ed.currentModule],
	);

	const prevModule = useMemo(() => ed?.prevModule, [ed?.prevModule]);
	const prevModuleModuleIsTri = useMemo(
		() =>
			prevModule &&
			schemaFunctions[prevModule.func]?.hasPole &&
			(prevModule.pole === "3P+N" || prevModule.pole === "4P"),
		[prevModule],
	);
	const _prevModuleTitle = useMemo(
		() =>
			(
				(prevModule?.id ?? "-") +
				" " +
				(prevModule && schemaFunctions[prevModule.func]
					? `(${schemaFunctions[prevModule.func].name})`
					: "")
			).trim(),
		[prevModule],
	);

	const rulesCurrentWires = {
		2: 1,
		6: 1.5,
		10: 1.5,
		15: 1.5,
		16: 1.5,
		20: 2.5,
		25: 4,
		30: 6,
		32: 6,
		40: 10,
		45: 10,
		50: 16,
		60: 16,
		63: 16,
		80: 25,
		90: 25,
		100: 35,
		125: 50,
		160: 75,
		180: 75,
		240: 150,
		250: 150,
	};

	const getLastFreeId = (func) => {
		const rows = switchboard.rows;

		const ids = [];
		rows.forEach((row) => {
			row.forEach((module) => {
				ids.push(module.id);
			});
		});

		let prefix = (func ?? VITE_DEFAULT_ID).trim().toUpperCase();
		if (prefix === "") prefix = VITE_DEFAULT_ID;

		let found = "";
		let count = 1;
		while (ids.includes(`${prefix}${count}`)) count++;
		found = `${prefix}${count}`;

		return found;
	};

	const lastFreeId = useMemo(() => {
		return getLastFreeId(ed.currentModule.func);
	}, [switchboard, ed.currentModule.func]);

	const onUpdateModuleEditor = (data) => {
		setEd((old) => ({
			...old,
			currentModule: { ...old.currentModule, ...data },
		}));
	};

	const getParentById = (parentId) => {
		const parent = Object.entries(getFilteredModulesBySchemaFuncs())
			.map(([_k, l]) => {
				const res = l
					.map((module) => (parentId === module.id ? module : null))
					.filter((f) => f !== null);

				if (res.length === 1) return res[0];
				return null;
			})
			.filter((f) => f !== null);
		if (!parent || !Array.isArray(parent)) return null;

		if (parent.length !== 1) return null;

		return parent[0];
	};

	const _getChildsOfParent = (parentId) => {
		const childs = Object.entries(getFilteredModulesBySchemaFuncs())
			.map(([_k, l]) => {
				return l
					.map((module) => (parentId === module.parentId ? module : null))
					.filter((f) => f !== null);
			})
			.filter((f) => f !== null);
		if (!childs || !Array.isArray(childs)) return null;

		return childs;
	};

	const parentModule = useMemo(
		() => getParentById(ed.currentModule.parentId),
		[ed.currentModule.parentId],
	);
	const parentModuleIsTri = useMemo(
		() =>
			parentModule &&
			schemaFunctions[parentModule.func]?.hasPole &&
			(parentModule.pole === "3P+N" || parentModule.pole === "4P"),
		[parentModule],
	);

	const source = useMemo(
		() =>
			(switchboard.sources ?? []).find((s) => s.id === ed.currentModule.srcId),
		[ed.currentModule.srcId],
	);
	const sourceModuleIsTri = useMemo(
		() => source && (source.pole === "3P+N" || source.pole === "4P"),
		[source],
	);

	const hasLine = useMemo(() => {
		return (
			((parentModule && parentModuleIsTri) || (source && sourceModuleIsTri)) &&
			schemaFunctions[ed.currentModule.func]?.hasPole &&
			(ed.currentModule.pole === "1P+N" || ed.currentModule.pole === "2P")
		);
	}, [
		parentModule,
		parentModuleIsTri,
		source,
		sourceModuleIsTri,
		ed.currentModule,
		schemaFunctions,
	]);

	const suggestLine = useMemo(() => {
		let suggestedLine = 0;

		if (moduleIsTri) return null;

		if (hasLine && parentModule && parentModuleIsTri) {
			if (ed.parentModulePosition.rowIndex === ed.rowIndex) {
				const dist =
					ed.modulePosition.position -
					(ed.parentModulePosition.position + (parentModule.span ?? 1));
				suggestedLine = dist % 3;
				if (suggestedLine === 0) suggestedLine = 3;
			}

			const prevModuleLine = parseInt((prevModule?.line ?? "0").trim(), 10);
			if (prevModuleLine > 0) {
				let sl = prevModuleLine + 1;
				if (sl > 3) sl = 1;
				if (suggestedLine !== sl) {
					suggestedLine = sl;
				}
			}
		}

		return suggestedLine > 0 ? suggestedLine : null;
	}, [
		ed.currentModule,
		ed.parentModulePosition,
		parentModule,
		parentModuleIsTri,
		hasLine,
		prevModule,
		prevModuleModuleIsTri,
	]);

	useEffect(() => {
		if (!hasLine) onUpdateModuleEditor({ line: "" });
	}, [hasLine]);

	useEffect(() => {
		if (hasBlankId) {
			onUpdateModuleEditor({ id: lastFreeId });
		}

		const sourcePole = source?.pole
			? polesCounter(source.pole.trim().toUpperCase())
			: 4;
		const currentPole = ed.currentModule.pole
			? polesCounter(ed.currentModule.pole.trim().toUpperCase())
			: 0;
		if (sourcePole === 1 && currentPole !== 1 && currentPole !== 2)
			onUpdateModuleEditor({ pole: sourcePole, line: "" });
	}, [hasBlankId]);

	const [fidc, setFidc] = useState(false);

	const deleteModule = () => {
		if (onHandleModuleClear(ed.rowIndex, ed.moduleIndex, ed.currentModule)) {
			onSetEditor(null);
		}
	};

	//useKeyPress("Delete", deleteModule, true);

	return (
		ed && (
			<Popup
				title={
					<div className="popup_title_content">
						<LazyImage
							className="popup_title_content_img"
							src={editIcon}
							title="Editer le module"
							alt="Editer le module"
						/>
						<span className="popup_title_content_id">
							{ed.currentModule.id ?? ""}
						</span>
						{ed.currentModule.text ? (
							<span className="popup_title_content_desc">
								/ {ed.currentModule.text ?? ""}
							</span>
						) : (
							""
						)}
					</div>
				}
				showCloseButton={true}
				onCancel={() => onSetEditor(null)}
				onOk={() => {
					onApplyModuleEditor({ ...ed });
				}}
				width={500}
				maxHeight={"97dvh"}
				className={`popup_flex`.trim()}
				popupStyle={{ overflow: internalPopupOpened ? "hidden" : null }}
				additionalButtons={[
					{
						text: "Supprimer",
						callback: () => {
							deleteModule();
						},
						style: { color: "red", borderColor: "red" },
						disabled: ed.currentModule.free,
					},
				]}
				noEnterKeyPressAllowed={noEnterKeyPressAllowed}
			>
				<div className="popup_rows" style={{ minHeight: "700px" }}>
					<div className={"editor_tabpages"}>
						<input
							type="checkbox"
							id="main_editor_tab"
							checked={editorTab === "main"}
							onChange={() => setEditorTab("main")}
						/>
						<label htmlFor="main_editor_tab">
							<LazyImage
								src={switchboardIcon}
								width="20"
								height="20"
								alt="Module"
							/>
							<span>Module</span>
						</label>
						<input
							type="checkbox"
							id="schema_editor_tab"
							checked={editorTab === "schema"}
							onChange={() => setEditorTab("schema")}
							disabled={
								!ed.currentModule.func ||
								!schemaFunctions[ed.currentModule.func]
							}
						/>
						<label htmlFor="schema_editor_tab">
							<LazyImage
								src={schemaIcon}
								width="20"
								height="20"
								alt="Caractéristiques"
							/>
							<span>Caractéristiques</span>
						</label>
					</div>

					{ed.errors.map((error, i) => (
						<div
							key={i}
							className="popup_row"
							style={{ "--left_column_size": "120px" }}
						>
							<div>&nbsp;</div>
							<div className="popup_error">{error}</div>
						</div>
					))}

					{editorTab === "main" && (
						<>
							<div
								className="popup_row"
								style={{ "--left_column_size": "120px" }}
							>
								<label htmlFor={`editor_func_${ed.currentModule.id.trim()}`}>
									Fonction
								</label>
								<div className="popup_row-flex">
									<EditorFunctionSelector
										id={`editor_func_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.func}
										onChange={(value) => {
											onUpdateModuleEditor({ func: value });
											if (
												schemaFunctions[ed.currentModule.func]
													?.hasShareWithChilds !== true
											) {
												onUpdateModuleEditor({ onlyChilds: true });
											}
											if (!fidc) {
												onUpdateModuleEditor({ id: getLastFreeId(value) });
											}
										}}
										title={
											schemaFunctions[ed.currentModule.func]?.description ??
											"Sélectionner la fonction"
										}
										autoFocus={ed?.focusedInputName === "func"}
									/>
								</div>
							</div>
							<div
								className="popup_row"
								style={{ "--left_column_size": "120px" }}
							>
								<label htmlFor={`editor_id_${ed.currentModule.id.trim()}`}>
									Identifiant
								</label>
								<div className="popup_row-flex">
									<input
										type="text"
										name="editor_id"
										id={`editor_id_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.id}
										onChange={(e) => {
											onUpdateModuleEditor({ id: e.target.value });
											if (!fidc) {
												setFidc(true);
											}
										}}
									/>
									<button
										type="button"
										title="Trouver le prochain identifiant disponible."
										onClick={() => {
											onUpdateModuleEditor({ id: lastFreeId });
											if (!fidc) {
												setFidc(true);
											}
										}}
									>
										<LazyImage
											src={assignIdIcon}
											width={22}
											height={22}
											alt="Trouver le prochain identifiant libre."
										/>
									</button>
									<button
										type="button"
										title={
											ed.currentModule.noAutoId === true
												? "Ne pas modfier cet identifiant lors d'une demande de re-numérotation automatique"
												: "Permettre la re-numérotation automatique de cet identifiant"
										}
										onClick={() =>
											onUpdateModuleEditor({
												noAutoId: !ed.currentModule.noAutoId,
											})
										}
										style={{
											backgroundColor:
												ed.currentModule.noAutoId !== true
													? "var(--primary-color)"
													: "initial",
										}}
									>
										<LazyImage
											src={
												ed.currentModule.noAutoId === true
													? numberManIcon
													: numberAutoIcon
											}
											width={22}
											height={22}
											style={{
												filter:
													ed.currentModule.noAutoId !== true
														? "invert()"
														: "initial",
											}}
											alt="Re-numérotation automatique."
										/>
									</button>
								</div>
							</div>
							<div
								className="popup_row"
								style={{ "--left_column_size": "120px" }}
							>
								<div></div>
								<span style={{ fontSize: "small", color: "#777" }}>
									└ Identifiant du module précédent:{" "}
									<b>{ed.prevModule?.id ?? "-"}</b>
								</span>
							</div>

							<div
								className="popup_row"
								style={{ "--left_column_size": "120px" }}
							>
								<label htmlFor={`editor_text_${ed.currentModule.id.trim()}`}>
									Libellé
								</label>
								<textarea
									name="editor_text"
									id={`editor_text_${ed.currentModule.id.trim()}`}
									value={ed.currentModule.text}
									onChange={(e) =>
										onUpdateModuleEditor({ text: e.target.value })
									}
									rows={3}
									autoFocus={ed?.focusedInputName === "text"}
									onFocus={() => setNoEnterKeyPressAllowed(true)}
									onBlur={() => setNoEnterKeyPressAllowed(false)}
								/>
							</div>

							<div
								className="popup_row"
								style={{
									alignItems: "center",
									"--left_column_size": "120px",
									gridTemplateColumns:
										"var(--left_column_size) calc(100% - 100px)",
									maxWidth: "100%",
								}}
							>
								<label htmlFor={`editor_grp_${ed.currentModule.id.trim()}`}>
									Couleur
								</label>
								<div
									className="popup_row-flex"
									style={{
										alignItems: "center",
										columnGap: "0.5rem",
										maxWidth: "100%",
									}}
								>
									<GroupColorSelector
										id={`editor_grp_${ed.currentModule.id.trim()}`}
										switchboard={switchboard}
										value={ed.currentModule.grp}
										onChange={(value) => onUpdateModuleEditor({ grp: value })}
										onOpened={(state) => setInternalPopupOpened(state)}
									/>
									<div
										style={{
											color: "gray",
											fontSize: "smaller",
										}}
									>
										Regrouppez vos circuits en utilisant des couleurs
										personnalisées.
									</div>
								</div>
							</div>

							<div
								className="popup_row"
								style={{
									alignItems: "center",
									"--left_column_size": "120px",
								}}
							>
								<label htmlFor={`editor_gekeep_${ed.currentModule.id.trim()}`}>
									Repère
								</label>
								<div
									className="popup_row-flex"
									style={{ alignItems: "center", columnGap: "0.5rem" }}
								>
									<input
										type="checkbox"
										id={`editor_gekeep_${ed.currentModule.id.trim()}`}
										checked={ed.currentModule.geKeep === true}
										onChange={(e) =>
											onUpdateModuleEditor({ geKeep: e.target.checked })
										}
										style={{ width: "auto", margin: 0 }}
									/>
									<label
										htmlFor={`editor_gekeep_${ed.currentModule.id.trim()}`}
										style={{ cursor: "pointer" }}
									>
										Repérer ce module
										{(switchboard?.theme?.markLabel ?? "").trim()
											? ` : ${switchboard.theme.markLabel.trim()}`
											: ""}
									</label>
									<div style={{ color: "gray", fontSize: "smaller" }}>
										(4 coins noirs ; signification dans « Modifier le thème »)
									</div>
								</div>
							</div>

							<div
								className="popup_row"
								style={{
									alignItems: "center",
									"--left_column_size": "120px",
									borderTop: "1px solid lightgray",
									paddingTop: "1em",
								}}
							>
								<label htmlFor={`editor_icon_${ed.currentModule.id.trim()}`}>
									Pictogramme
								</label>
								<Suspense
									fallback={<div style={{ lineHeight: "40px" }}>...</div>}
								>
									<IconSelector
										id={`editor_icon_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.icon}
										onChange={(selectedIcon, selected) => {
											if (
												!ed.currentModule.icon ||
												(selectedIcon && ed.currentModule.icon !== selectedIcon)
											) {
												onUpdateModuleEditor({
													icon: selectedIcon,
													coef: selected?.coef ?? 0.5,
												});

												if (selected?.func && ed.currentModule.func === "") {
													onUpdateModuleEditor({ func: selected?.func });
												}

												if (selected?.crb && ed.currentModule.crb === "")
													onUpdateModuleEditor({ crb: selected?.crb });

												if (
													selected?.current &&
													ed.currentModule.current === ""
												)
													onUpdateModuleEditor({
														current: selected?.current,
													});

												if (selected?.wire && ed.currentModule.wire === "") {
													let w = 0;
													if (ed.currentModule.current !== "") {
														const c = parseInt(
															(ed.currentModule.current ?? "").replace(
																/\D/g,
																"",
															),
															10,
														);
														w = rulesCurrentWires[c] ?? 0;
													}
													onUpdateModuleEditor({
														wire: w > 0 ? `${w}` : selected?.wire,
													});
												}

												if (selected?.modtype && !isCustomFunction)
													onUpdateModuleEditor({
														modtype: selected?.modtype,
													});
											}
											if (!selected || !selectedIcon) {
												onUpdateModuleEditor({ icon: null, modtype: "" });
											}
										}}
										autoFocus={ed?.focusedInputName === "icon"}
									/>
								</Suspense>
							</div>

							{true && (
								<div
									className="popup_row"
									style={{
										alignItems: "center",
										"--left_column_size": "120px",
									}}
								>
									<label
										htmlFor={`editor_icon2_${ed.currentModule.id.trim()}`}
										title="Pictogramme affiché à côté du premier (facultatif)"
									>
										Pictogramme 2
									</label>
									<Suspense
										fallback={<div style={{ lineHeight: "40px" }}>...</div>}
									>
										<IconSelector
											id={`editor_icon2_${ed.currentModule.id.trim()}`}
											value={ed.currentModule.icon2 ?? null}
											onChange={(selectedIcon) => {
												const v = selectedIcon || null;
												if ((ed.currentModule.icon2 ?? null) !== v)
													onUpdateModuleEditor({ icon2: v });
											}}
										/>
									</Suspense>
								</div>
							)}

							<div
								className="popup_row"
								style={{
									"--left_column_size": "120px",
									borderBottom: "1px solid lightgray",
									paddingBottom: "1em",
								}}
							>
								<label
									htmlFor={`editor_modtype_${(ed.currentModule?.modtype ?? "").trim()}`}
								>
									Type
								</label>
								<input
									type="text"
									name="editor_modtype"
									id={`editor_modtype_${(ed.currentModule?.modtype ?? "").trim()}`}
									value={ed.currentModule?.modtype ?? ""}
									onChange={(e) => {
										onUpdateModuleEditor({ modtype: e.target.value });
										setIsCustomFunction((old) => {
											const isCF = old && e.target.value.trim() !== "";
											return isCF;
										});
									}}
									onInput={(e) => {
										setIsCustomFunction(e.target.value.trim() !== "");
									}}
									autoFocus={ed?.focusedInputName === "type"}
								/>
							</div>

							<div
								className="popup_row"
								style={{ "--left_column_size": "120px" }}
							>
								<label htmlFor={`editor_desc_${ed.currentModule.id.trim()}`}>
									Annotations
									<br />
									<span style={{ fontSize: "0.8em", color: "gray" }}>
										(nomenclature)
									</span>
								</label>
								<textarea
									name="editor_desc"
									id={`editor_desc_${ed.currentModule.id.trim()}`}
									value={ed.currentModule.desc}
									onChange={(e) =>
										onUpdateModuleEditor({ desc: e.target.value })
									}
									rows={5}
									autoFocus={ed?.focusedInputName === "desc"}
									onFocus={() => setNoEnterKeyPressAllowed(true)}
									onBlur={() => setNoEnterKeyPressAllowed(false)}
								/>
							</div>

							<div
								style={{
									display: "flex",
									flexDirection: "column",
									marginInline: "auto",
									alignItems: "center",
									width: "100%",
									marginTop: "auto",
									height: `calc(${switchboard.height}mm + 1mm + 2.1em)`,
									minHeight: `calc(${switchboard.height}mm + 1mm + 2.1em)`,
									maxHeight: `calc(${switchboard.height}mm + 1mm + 2.1em)`,
								}}
							>
								<h5
									style={{
										color: "gray",
										width: "100%",
										borderBottom: "1px solid lightgray",
										margin: 0,
									}}
								>
									Etiquette de démonstration
								</h5>
								<div
									style={{
										borderRadius: "5px",
										border: "1px solid darkgray",
										width: "min-content",
										maxWidth: "100%",
										overflowX: "auto",
										marginTop: "1em",
										height: `calc(${switchboard.height}mm + 1mm)`,
										minHeight: `calc(${switchboard.height}mm + 1mm)`,
										maxHeight: `calc(${switchboard.height}mm + 1mm)`,
										overflowY: "hidden",
									}}
								>
									<Module
										isDemo={true}
										item={{
											...ed.currentModule,
											free: false,
										}}
										modulePosition={1}
										rowPosition={1}
										theme={theme}
										style={{
											"--h": `calc(${switchboard.height}mm + 1mm)`,
											"--sw": `calc(${stepSize}mm + 1px)`,
										}}
									/>
								</div>
							</div>
						</>
					)}

					{editorTab === "schema" && (
						<>
							{ed.currentModule.func && (
								<>
									<div
										className="popup_row"
										style={{ "--left_column_size": "120px" }}
									>
										<label
											htmlFor={`editor_schparent_${ed.currentModule.id.trim()}`}
										>
											Parent
										</label>
										<div
											className="popup_row-grid"
											style={{ gridTemplateColumns: "1fr" }}
										>
											<EditorParentSelector
												id={`editor_schparent_${ed.currentModule.id.trim()}`}
												currentModuleId={ed.currentModule.id}
												currentPole={ed.currentModule.pole}
												filteredModulesListBySchemaFuncs={getFilteredModulesBySchemaFuncs()}
												getModuleById={getModuleById}
												sources={switchboard.sources ?? []}
												onParentChange={(value) => {
													onUpdateModuleEditor({ parentId: value });
													const prt = getParentById(value);
													const srcId =
														prt?.srcId ?? ed.currentModule.srcId ?? "";
													onUpdateModuleEditor({ srcId });
												}}
												onSourceChange={(value) => {
													onUpdateModuleEditor({ parentId: "" });
													onUpdateModuleEditor({ srcId: value });
												}}
											/>
										</div>
									</div>
									<div
										className="popup_row"
										style={{
											"--left_column_size": "120px",
											borderBottom:
												schemaFunctions[ed.currentModule.func]
													?.supportContacts === true
													? "initial"
													: "1px solid lightgray",
											paddingBottom:
												schemaFunctions[ed.currentModule.func]
													?.supportContacts === true
													? "initial"
													: "1em",
										}}
									>
										<div></div>
										<span style={{ fontSize: "small", color: "#777" }}>
											└ Parent du module précédent:{" "}
											<b>{prevModule?.parentId ?? "-"}</b>
										</span>
									</div>
									<div
										className="popup_row"
										style={{ "--left_column_size": "120px" }}
									>
										<label
											htmlFor={`editor_func_${ed.currentModule.id.trim()}`}
										>
											Enfants
										</label>
										<EditorParallelSelector
											id={`editor_contacts_parent_parallel_${ed.currentModule.id.trim()}`}
											disabled={
												schemaFunctions[ed.currentModule.func]
													?.hasShareWithChilds !== true
											}
											value={ed.currentModule.onlyChilds ?? true}
											onChange={(value) =>
												onUpdateModuleEditor({ onlyChilds: value })
											}
										/>
									</div>
								</>
							)}

							{ed.currentModule.func &&
								schemaFunctions[ed.currentModule.func]?.supportContacts ===
									true && (
									<div
										className="popup_row"
										style={{
											"--left_column_size": "120px",
											alignItems: "center",
										}}
									>
										<label
											htmlFor={`editor_contacts_${ed.currentModule.id.trim()}`}
										>
											Asservi par
										</label>
										<div
											className="popup_row-grid"
											style={{ gridTemplateColumns: "1fr 67px" }}
										>
											<EditorMultiContactSelector
												id={`editor_multi_contacts_${ed.currentModule.id.trim()}`}
												value={ed.currentModule.kcId}
												currentModuleId={ed.currentModule.id}
												filteredModulesListBySchemaFuncs={getFilteredModulesBySchemaFuncs()}
												onChange={(value) => {
													onUpdateModuleEditor({ kcId: value });
													if (value.length === 0)
														onUpdateModuleEditor({ partialKc: false });
												}}
											/>
											<EditorContactAsservSelector
												id={`editor_contacts_asserv_${ed.currentModule.id.trim()}`}
												disabled={ed.currentModule.kcId === ""}
												value={ed.currentModule.partialKc ?? false}
												onChange={(value) =>
													onUpdateModuleEditor({ partialKc: value })
												}
											/>
										</div>
									</div>
								)}

							{Object.values(schemaFunctions).filter((v) =>
								(v.allowedAccessories ?? []).includes(ed.currentModule.func),
							).length > 0 && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label htmlFor={`editor_crb_${ed.currentModule.id.trim()}`}>
										Accouplé à
									</label>
									<EditorAssociateAccessories
										id={`editor_associate_${ed.currentModule.id.trim()}`}
										currentModuleId={ed.currentModule.id}
										currentModuleFunc={ed.currentModule.func}
										filteredModulesListBySchemaFuncs={getFilteredModulesBySchemaFuncs()}
										getModuleById={getModuleById}
										onChange={(value) =>
											onUpdateModuleEditor({ associateId: value })
										}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasCrb && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label htmlFor={`editor_crb_${ed.currentModule.id.trim()}`}>
										Courbe
									</label>
									<EditorCrbSelector
										id={`editor_crb_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.crb}
										onChange={(value) => onUpdateModuleEditor({ crb: value })}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasCurrent && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label
										htmlFor={`editor_current_${ed.currentModule.id.trim()}`}
									>
										Calibre
									</label>
									<EditorCurrentSelector
										id={`editor_current_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.current}
										onChange={(value) =>
											onUpdateModuleEditor({ current: value })
										}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasType && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label htmlFor={`editor_type_${ed.currentModule.id.trim()}`}>
										Type
									</label>
									<EditorTypeSelector
										id={`editor_type_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.type}
										onChange={(value) => onUpdateModuleEditor({ type: value })}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasType && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label
										htmlFor={`editor_sensibility_${ed.currentModule.id.trim()}`}
									>
										Sensibilité
									</label>
									<EditorSensibilitySelector
										id={`editor_sensibility_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.sensibility}
										allowed={[
											"10mA",
											"30mA",
											switchboard.projectType === "T" ? "300mA" : null,
										].filter((f) => f !== null)}
										onChange={(value) =>
											onUpdateModuleEditor({ sensibility: value })
										}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasNONCChoice && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label
										htmlFor={`editor_current_${ed.currentModule.id.trim()}`}
									>
										Type
									</label>
									<EditorContactTypeSelector
										id={`editor_contact_type_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.kcType ?? "NO"}
										onChange={(value) =>
											onUpdateModuleEditor({ kcType: value })
										}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasWire && (
								<div
									className="popup_row"
									style={{ "--left_column_size": "120px" }}
								>
									<label htmlFor={`editor_wire_${ed.currentModule.id.trim()}`}>
										Section
									</label>
									<EditorWireSelector
										id={`editor_wire_${ed.currentModule.id.trim()}`}
										value={ed.currentModule.wire}
										onChange={(value) => onUpdateModuleEditor({ wire: value })}
										current={parseInt(
											(ed.currentModule.current ?? "").replace(/\D/g, ""),
											10,
										)}
										rules={rulesCurrentWires}
									/>
								</div>
							)}

							{schemaFunctions[ed.currentModule.func]?.hasPole && (
								<div
									className={`popup_row ${hasLine ? "three" : ""}`.trim()}
									style={{ "--left_column_size": "120px" }}
								>
									<label htmlFor={`editor_pole_${ed.currentModule.id.trim()}`}>
										Pôles
									</label>
									<EditorPoleSelector
										id={`editor_pole_${ed.currentModule.id.trim()}`}
										parentModule={getParentById(ed.currentModule.parentId)}
										source={(switchboard.sources ?? []).find(
											(s) => s.id === ed.currentModule.srcId,
										)}
										value={ed.currentModule.pole}
										onChange={(value, vref) => {
											onUpdateModuleEditor({ pole: value, vref });
										}}
										style={{ flex: 1 }}
										allowed={
											ed.currentModule.func === "rp"
												? ["2P", "4P"]
												: ["1P+N", "2P", "3P", "3P+N", "4P"]
										}
									/>
									{hasLine && (
										<EditorLineSelector
											id={`editor_line_${ed.currentModule.id.trim()}`}
											suggested={suggestLine}
											value={ed.currentModule.line}
											onChange={(value) =>
												onUpdateModuleEditor({ line: value })
											}
										/>
									)}
								</div>
							)}

							{ed.currentModule.func && (
								<div
									style={{
										display: "flex",
										flexDirection: "column",
										marginInline: "auto",
										marginTop: "auto",
										alignItems: "center",
										width: "100%",
									}}
								>
									<h5
										style={{
											color: "gray",
											width: "100%",
											borderBottom: "1px solid lightgray",
											margin: 0,
										}}
									>
										Symbole de démonstration
									</h5>
									<div
										style={{
											width: "100px",
											minWidth: "70px",
											height: "100px",
											maxWidth: "100%",
											overflowX: "hidden",
											marginTop: "1em",
											overflowY: "hidden",
										}}
									>
										<SchemaSymbol module={ed.currentModule} />
									</div>
								</div>
							)}
						</>
					)}
				</div>
			</Popup>
		)
	);
}
