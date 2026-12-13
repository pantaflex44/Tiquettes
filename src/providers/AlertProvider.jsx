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

import { useState } from "react";
import Popup from "../components/Popup";
import AlertContext from "./AlertContext";

export default function AlertProvider({ children }) {
	const [details, setDetails] = useState("");
	const [visible, setVisible] = useState(false);

	const show = (newTitle, newMessage) => {
		const m = newMessage.trim();
		if (m === "") {
			setVisible(false);
			return;
		}
		setDetails({ title: newTitle ? newTitle.trim() : undefined, message: m });
		setVisible(true);
	};

	return (
		<AlertContext.Provider value={{ isVisible: visible, show }}>
			{children}
			{visible && (
				<Popup
					popupClassName={"alert"}
					style={{
						marginTop: details.title !== undefined ? null : "2rem",
						marginBottom: details.title !== undefined ? null : "2rem",
					}}
					title={details?.title ?? ""}
					showOkButton={true}
					onOk={() => {
						setVisible(false);
					}}
					showCloseButton={true}
					showCancelButton={false}
					onCancel={() => {
						setVisible(false);
					}}
					showTitleBox={details.title !== undefined}
				>
					{details.message}
				</Popup>
			)}
		</AlertContext.Provider>
	);
}
