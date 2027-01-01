import { createApp } from './app.js'
import { connect } from './models.js'

const { JWT_SECRET, CLIENT_ORIGIN, MONGODB_URI, PORT = 4000 } = process.env
const app = createApp({ secret: JWT_SECRET, origin: CLIENT_ORIGIN })
await connect(MONGODB_URI)
app.listen(PORT, () => console.log('Lecture Desk listening on port ' + PORT))
