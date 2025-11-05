import { useContext } from "react";

import {AuthContext} from "./ContextDefinitions";

export const useAuth = () => useContext(AuthContext);