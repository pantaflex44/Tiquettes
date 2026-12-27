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

import { useMemo } from "react";

import "../css/popup.css";

import prevIcon from "../assets/arrow-left.svg";
import nextIcon from "../assets/arrow-right.svg";
import okIcon from "../assets/check.svg";
import loadingIcon from "../assets/loading_mini.gif";
import cancelIcon from "../assets/x.svg";
import useKeyPress from "../hooks/useKeyPress";
import DragMove from "./DragMove";
import LazyImage from "./LazyImage";

export default function Popup({
	id,
	title,
	children,
	style = {},
	popupStyle = {},
	className = null,
	popupClassName = null,
	important = false,
	width = 440,
	maxHeight = null,
	noPadding = false,
	showCloseButton = true,
	showCancelButton = true,
	showOkButton = true,
	showPrevButton = false,
	showNextButton = false,
	showTitleBox = true,
	buttonsDisabled = false,
	okButtonDisabled = false,
	cancelButtonDisabled = false,
	prevButtonDisabled = false,
	nextButtonDisabled = false,
	loading = false,
	withOverflow = true,
	additionalButtons = [],
	additionalButtonsPosition = "start",
	onCancel = null,
	onOk = null,
	onPrev = null,
	onNext = null,
	cancelButtonContent = (
		<div
			style={{
				display: "flex",
				flexDirection: "row",
				alignItems: "center",
				columnGap: "0.5rem",
			}}
			title={"Annuler et fermer"}
		>
			<LazyImage src={cancelIcon} alt={"Annuler"} width={18} height={18} />
			<span className={"additional_buttons_text"}>Annuler</span>
		</div>
	),
	prevButtonContent = (
		<div
			style={{
				display: "flex",
				flexDirection: "row",
				alignItems: "center",
				columnGap: "0.5rem",
			}}
			title={"Précédent"}
		>
			<LazyImage src={prevIcon} alt={"Précédent"} width={18} height={18} />
			<span className={"additional_buttons_text"}>Précédent</span>
		</div>
	),
	nextButtonContent = (
		<div
			style={{
				display: "flex",
				flexDirection: "row",
				alignItems: "center",
				columnGap: "0.5rem",
			}}
			title={"Suivant"}
		>
			<LazyImage src={nextIcon} alt={"Suivant"} width={18} height={18} />
			<span className={"additional_buttons_text"}>Suivant</span>
		</div>
	),
	okButtonContent = (
		<div
			style={{
				display: "flex",
				flexDirection: "row",
				alignItems: "center",
				columnGap: "0.5rem",
			}}
			title={"Valider et fermer"}
		>
			<LazyImage src={okIcon} alt={"Valider"} width={18} height={18} />
			<span className={"additional_buttons_text"}>Valider</span>
		</div>
	),
	noEnterKeyPressAllowed = false,
}) {
	useKeyPress("Enter", onOk, true, !noEnterKeyPressAllowed);
	useKeyPress("Escape", onCancel, true);

	const buttons = useMemo(
		() => ({
			close: showCloseButton,
			cancel: showCancelButton,
			ok: showOkButton,
			prev: showPrevButton,
			next: showNextButton,
		}),
		[
			showCancelButton,
			showOkButton,
			showCloseButton,
			showPrevButton,
			showNextButton,
		],
	);

	return (
		<div
			className={`popup-overflow ${withOverflow ? "" : "transparent"}`.trim()}
		>
			<div
				id={id}
				className={`popup ${loading ? "loading" : ""} ${popupClassName ?? ""}`.trim()}
				tabIndex={0}
				style={{
					...popupStyle,
					width: `${width}px`,
					maxHeight: maxHeight ? `${maxHeight}` : null,
				}}
			>
				{showTitleBox && (
					<DragMove element={id}>
						<div
							className="popup_title-box"
							style={{
								position: "sticky",
								top: 0,
								background: "#FFF",
								paddingBottom: "0.1rem",
								marginBottom: noPadding ? 0 : "1rem",
							}}
						>
							<div
								className="popup_title"
								style={{ color: important ? "red" : null }}
							>
								{title}
							</div>
							{buttons.close && (
								<div className="popup_cancel" onClick={onCancel}>
									<LazyImage
										src={cancelIcon}
										alt="Annuler"
										width={24}
										height={24}
									/>
								</div>
							)}
						</div>
					</DragMove>
				)}

				<div
					className={`popup_content ${className}`}
					style={
						noPadding
							? { ...style, marginInline: noPadding ? 0 : "1.5rem" }
							: style
					}
				>
					{children}
				</div>

				{loading && (
					<div className={"popup_loading_box"}>
						<LazyImage
							src={loadingIcon}
							width={40}
							height={40}
							alt={"Chargement..."}
						/>
						<span>Chargement ...</span>
					</div>
				)}

				<div
					className="popup_buttons"
					style={{ marginTop: noPadding ? 0 : "1rem" }}
				>
					<div
						className="popup_buttons_box "
						style={{ justifyContent: additionalButtonsPosition }}
					>
						{Array.isArray(additionalButtons) &&
							additionalButtons.map((b, i) => {
								if (!b.text || !b.callback) return null;
								const { text, callback, ...props } = b;
								if (typeof text === "string" && text.trim() === "") return null;

								let p = { ...props };
								if (buttonsDisabled) {
									let cls = (p.className ?? "").replaceAll(/disabled/gi, "");
									cls = `${cls} disabled`;
									p = { ...p, className: cls };
								}

								return (
									<button
										key={i}
										{...p}
										onClick={() => callback()}
										title={b.title}
									>
										{text}
									</button>
								);
							})}
					</div>

					{(buttons.cancel || buttons.ok) && (
						<div className="popup_buttons_box">
							{buttons.cancel && (
								<button
									type="button"
									className={`cancel ${buttonsDisabled || cancelButtonDisabled ? "disabled" : ""}`.trim()}
									onClick={onCancel}
								>
									{cancelButtonContent}
								</button>
							)}
							{buttons.prev && (
								<button
									type="button"
									className={`prev ${buttonsDisabled || prevButtonDisabled ? "disabled" : ""}`.trim()}
									onClick={onPrev}
								>
									{prevButtonContent}
								</button>
							)}
							{buttons.next && (
								<button
									type="button"
									className={`next ${buttonsDisabled || nextButtonDisabled ? "disabled" : ""}`.trim()}
									onClick={onNext}
								>
									{nextButtonContent}
								</button>
							)}
							{buttons.ok && (
								<button
									type="button"
									className={`ok ${buttonsDisabled || okButtonDisabled ? "disabled" : ""}`.trim()}
									onClick={onOk}
								>
									{okButtonContent}
								</button>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
