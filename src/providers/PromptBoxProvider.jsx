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

import { useRef, useState } from "react";
import clearIcon from "../assets/x.svg";
import LazyImage from "../components/LazyImage";
import Popup from "../components/Popup";
import PromptBoxContext from "./PromptBoxContext";

export default function PromptBoxProvider({ children }) {
	const [opened, setOpened] = useState(false);
	const [details, setDetails] = useState(null);

	const show = (
		title,
		message,
		actions = null,
		important = false,
		withOverflow = true,
		defaultValue = "",
	) => {
		setOpened(false);

		const m = message.trim();
		if (m === "") {
			setDetails(null);
			return;
		}

		const a = Array.isArray(actions)
			? actions
					.map((i, n) => {
						const keys = Object.keys(i);
						if (!keys.includes("text") || !keys.includes("callback"))
							return null;

						const t = `${i.text}`.trim();
						if (t === "") return null;

						let c = i.callback;
						if (!c)
							c = () => {
								setOpened(false);
								setDetails(null);
							};
						if (typeof c !== "function") return null;

						const o = keys.includes("order") ? parseInt(i.order, 10) : n;

						const h = keys.includes("highlight") ? i.highlight === true : false;
						let s = keys.includes("style") ? i.style : null;
						if (h) {
							s = {
								...s,
								color: "var(--primary-color)",
								borderColor: "var(--primary-color)",
							};
						}

						const b = {
							text: t,
							callback: () => {
								c();
								setOpened(false);
								setDetails(null);
							},
							style: s,
						};

						return { text: t, callBack: c, order: o, button: b };
					})
					.filter((i) => i !== null)
					.sort((a, b) => {
						if (a.order < b.order) return -1;
						if (a.order > b.order) return 1;
						return 0;
					})
			: [];

		setDetails({
			important: important === true,
			title: title ? title.trim() : null,
			message: m,
			actions: a,
			withOverflow: withOverflow === true,
			value: defaultValue ? defaultValue.trim() : "",
		});

		setOpened(true);
	};

	const inputRef = useRef();
	const getValue = () => inputRef.current?.value;

	return (
		<PromptBoxContext.Provider
			value={{
				show,
				opened,
				getValue,
			}}
		>
			{children}
			{opened && (
				<Popup
					id="promptbox_popup"
					popupClassName={"alert"}
					style={{
						marginTop: !details?.title ? null : "2rem",
						marginBottom: !details?.title ? null : "2rem",
					}}
					title={details?.title ?? ""}
					showOkButton={false}
					onOk={() => {
						setOpened(false);
						setDetails(null);
					}}
					showCloseButton={true}
					showCancelButton={false}
					onCancel={() => {
						setOpened(false);
						setDetails(null);
					}}
					showTitleBox={details?.title}
					important={details?.important ?? false}
					withOverflow={details?.withOverflow ?? true}
					additionalButtons={details?.actions?.map((a) => a.button)}
					additionalButtonsPosition="end"
				>
					{details?.message ?? ""}
					<div
						className="popup_row prompt"
						style={{
							"--left_column_size": "100%",
							marginTop: "0.5rem",
						}}
					>
						<input
							ref={inputRef}
							type="text"
							id="ds"
							value={details?.value ?? ""}
							onChange={(e) => {
								setDetails((old) => ({ ...old, value: e.target.value }));
							}}
							autoFocus={true}
							style={{
								flex: 1,
								fontSize: "110%",
							}}
						/>
						<button
							type={"button"}
							onClick={() => setDetails((old) => ({ ...old, value: "" }))}
						>
							<LazyImage src={clearIcon} />
						</button>
					</div>
				</Popup>
			)}
		</PromptBoxContext.Provider>
	);
}
