const express = require('express')
const { dashboard } = require('./usage')
const data = dashboard(require('./service-usage.json'))

const app = express()
app.get('/api/usage', (req, res) => res.json(data))
app.use(express.static(__dirname + '/public'))

const port = process.env.PORT || 3210
app.listen(port, '127.0.0.1', error => {
  if (error) throw error
  console.log(`Dashboard at http://localhost:${port}`)
})
