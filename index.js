const express = require('express')
const app = express();
const userModel = require('./routes/users')
const postModel = require('./routes/posts.js')
const upload = require('./routes/multer')
const path = require('path')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser');
// Middelware & Settings
app.set('view engine', 'ejs')
app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// JWt Authentication 
app.get('/', async (req, res) => { res.render('regi') })
app.get('/login', async (req, res) => { res.render('login') })
// Create user with hash Password
app.post('/register', upload.single('image'), async (req, res) => {
    const { username, email, password } = req.body;
    const imagefile = req.file ? req.file.filename : null;
    const hash = await bcrypt.hash(password, 10)
    const user = await userModel.create({ username, email, password: hash, image: imagefile })
    res.redirect('/login')
})
// Login User With Jwt Token
app.post('/login', async (req, res) => {
    const { email, password } = req.body
    const user = await userModel.findOne({ email })
    if (!user) return res.send('User Not Found')
    const result = await bcrypt.compare(password, user.password)
    if (!result) return res.send('Wrong Password')
    const token = jwt.sign({ email, userid: user._id }, "sh4u")
    res.cookie('token', token)
    res.redirect('/profile')
});

// ===== Middleware for Auth =====
function isLoggedIn(req, res, next) {
    const token = req.cookies.token;
    if (!token) return res.redirect('/login');
    const { userid, email } = jwt.verify(token, "sh4u");
    req.user = { _id: userid, email };
    next();
}

// Profile Route
app.get('/profile', isLoggedIn, async (req, res) => {
    const user = await userModel.findById(req.user._id).populate('posts')
    res.render('profile', { user })
    console.log(user)
})

app.get('/logout', (req, res) => {
    res.clearCookie('token')
    res.redirect('/login')
})

app.get('/createPost', async (req, res) => {
    res.render('createPost')
})

app.post('/createPost', isLoggedIn, upload.single('image'), async (req, res) => {
    const { title, desc } = req.body;
    const imagefile = req.file ? req.file.filename : null;
    const post = await postModel.create({ title, desc, image: imagefile, user: req.user._id });
    await userModel.findByIdAndUpdate(req.user._id, { $push: { posts: post._id } });
    res.redirect('/profile')
})

app.get('/editPost/:id', async (req, res) => {
    const post = await postModel.findById(req.params.id)
    res.render('editPost', { post })
})

app.post('/editPost/:id', upload.single('image'), async (req, res) => {
    const { title, desc } = req.body
    const imagefile = req.file ? req.file.filename : null
    await postModel.findByIdAndUpdate(req.params.id, { title, desc, image: imagefile })
    res.redirect('/profile')
})

app.get('/delete/:id', async (req, res) => {
    await postModel.findByIdAndDelete(req.params.id);
    res.redirect('/profile')
})

app.get('/singlePost/:id', async (req, res) => {
    const post = await postModel.findById(req.params.id)
    res.render('singlePost', { post })
})


app.listen(3000, () => { console.log('server is running on http://localhost:3000') })