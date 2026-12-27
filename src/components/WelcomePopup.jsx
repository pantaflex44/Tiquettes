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

import "../css/welcomePopup.css";

import * as pkg from "../../package.json" with { type: "json" };

import projectIcon from "../assets/project.svg";
import quickProjectIcon from "../assets/quickproject.svg";
import importIcon from "../assets/upload.svg";
import LazyImage from "./LazyImage.jsx";
import Popup from "./Popup.jsx";

export default function WelcomePopup({
	onCancel,
	onNewProject,
	onNewQuickProject,
	onImportProject,
}) {
	return (
		<Popup
			id="welcome_popup"
			title={`Bienvenue sur Tiquettes v${pkg.version}`}
			showCloseButton={false}
			onCancel={() => onCancel()}
			showOkButton={false}
		>
			<ul className="bigList">
				<li
					onClick={() => {
						onNewQuickProject();
					}}
				>
					<LazyImage
						src={quickProjectIcon}
						width={64}
						height={64}
						alt="Nouveau projet rapide"
					/>
					<div className="bigList-content">
						<div className="bigList-content_title">Nouveau projet rapide</div>
						<div className="bigList-content_description">
							Démarrez rapidement un nouveau projet avec les configurations par
							défaut.
						</div>
					</div>
				</li>
				<li
					onClick={() => {
						onNewProject();
					}}
				>
					<LazyImage
						src={projectIcon}
						width={64}
						height={64}
						alt="Assistant de création d'un nouveau projet"
					/>
					<div className="bigList-content">
						<div className="bigList-content_title">Assistant de création</div>
						<div className="bigList-content_description">
							Démarrez librement votre nouveau projet. C&#39;est à vous de
							renseigner toutes les informations requises.
						</div>
					</div>
				</li>
				<li
					onClick={() => {
						onImportProject();
					}}
				>
					<LazyImage
						src={importIcon}
						width={64}
						height={64}
						alt="Importer un projet"
					/>
					<div className="bigList-content">
						<div className="bigList-content_title">
							Importer un projet existant
						</div>
						<div className="bigList-content_description">
							Chargez facilement un ancien projet depuis votre ordinateur.
						</div>
					</div>
				</li>
			</ul>
		</Popup>
	);
}
