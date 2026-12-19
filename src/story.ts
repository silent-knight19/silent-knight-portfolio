import './main'
import { setupDemo } from './demos'

const key = document.body.dataset.story
if (key === 'switchyard' || key === 'roundset') setupDemo(document.querySelector('#instrument')!, key)
