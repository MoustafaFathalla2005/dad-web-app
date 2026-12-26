import {cloudRelay} from './school.js'
import {webhook,telegramAPI} from './_telegram.js'
export default webhook(process.env,cloudRelay,telegramAPI(process.env.BAYAN_TG_TOKEN))
