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

import "../css/row.css";
import Module from "./Module";
import RowActionsElement from "./RowActionsElement";
import RowAddElement from "./RowAddElement";

function Row({
	switchboard,
	rowPosition,
	rowIndex,
	items,
	theme,
	clipboard,
	isLastRow,
	isFirstRow,
	style = {},
	onModuleGrow = null,
	onModuleShrink = null,
	moduleGrowAllowed = null,
	moduleShrinkAllowed = null,
	moduleMoveLeftAllowed = null,
	moduleMoveRightAllowed = null,
	onModuleClear = null,
	onModuleEdit = null,
	onEditSymbol = null,
	onModuleCopy = null,
	onModuleCut = null,
	onModulePaste = null,
	onModuleSwitchAction = null,
	onModuleSwitch = null,
	onModuleCancelPaste = null,
	modulePasteAllowed = null,
	moduleSwitchAllowed = null,
	onModuleMoveLeft = null,
	onModuleMoveRight = null,
	onModuleHalf = null,
	onRowAddAfter = null,
	onRowAddBefore = null,
	onRowDelete = null,
	onRowMoveUp = null,
	onRowMoveDown = null,
	rowAddAllowed = null,
	rowDeleteAllowed = null,
	printFreeModuleAllowed = null,
	hasClipboard = false,
	rowName = "",
	onRowRename = null,
}) {
	return (
		<div
			className={`switchboard_row row_${rowPosition}`}
			id={`row_${rowPosition}`}
		>
			{rowPosition === 1 && (
				<RowAddElement
					onRowAdd={onRowAddBefore}
					rowIndex={rowIndex}
					rowAddAllowed={rowAddAllowed}
					isFirstRow={top}
				/>
			)}

			<RowActionsElement
				onRowDelete={onRowDelete}
				onRowMoveUp={onRowMoveUp}
				onRowMoveDown={onRowMoveDown}
				rowIndex={rowIndex}
				rowPosition={rowPosition}
				rowAddAllowed={rowAddAllowed}
				rowDeleteAllowed={rowDeleteAllowed}
				isLastRow={isLastRow}
				isFirstRow={isFirstRow}
				rowName={rowName}
				onRowRename={onRowRename}
			/>

			<div className="row" style={style}>
				{items.map((item, i) => {
					return (
						<div key={i} className="row-block">
							<Module
								item={item}
								switchboard={switchboard}
								modulePosition={i + 1}
								rowPosition={rowPosition}
								theme={theme}
								clipboard={clipboard}
								style={{
									"--h": style["--h"],
									"--sw": style["--sw"],
								}}
								onGrow={(item, moduleRef) => onModuleGrow(i, item, moduleRef)}
								onShrink={(item, moduleRef) =>
									onModuleShrink(i, item, moduleRef)
								}
								onClear={(item) => onModuleClear(i, item)}
								onEdit={(item) => onModuleEdit(i, item)}
								onEditSymbol={(item) => onEditSymbol(i, item)}
								onCopy={(item) => onModuleCopy(i, item)}
								onCut={(item) => onModuleCut(i, item)}
								onPaste={(item) => onModulePaste(i, item)}
								onSwitchAction={(item) => onModuleSwitchAction(i, item)}
								onSwitch={(item) => onModuleSwitch(i, item)}
								cancelPaste={() => onModuleCancelPaste()}
								pasteAllowed={(item) => modulePasteAllowed(i, item)}
								switchAllowed={(item) => moduleSwitchAllowed(i, item)}
								hasClipboard={hasClipboard}
								shrinkAllowed={(item) => moduleShrinkAllowed(i, item)}
								growAllowed={(item) => moduleGrowAllowed(i, item)}
								moveLeftAllowed={(item) => moduleMoveLeftAllowed(i, item)}
								moveRightAllowed={(item) => moduleMoveRightAllowed(i, item)}
								onMoveLeft={(item, moduleRef) =>
									onModuleMoveLeft(i, item, moduleRef)
								}
								onMoveRight={(item, moduleRef) =>
									onModuleMoveRight(i, item, moduleRef)
								}
								onHalf={(item, mode) => onModuleHalf(i, item, mode)}
								printFreeModuleAllowed={() => printFreeModuleAllowed()}
							/>
						</div>
					);
				})}
			</div>

			<RowAddElement
				onRowAdd={onRowAddAfter}
				rowIndex={rowIndex}
				rowAddAllowed={rowAddAllowed}
				isFirstRow={false}
			/>
		</div>
	);
}

export default Row;
