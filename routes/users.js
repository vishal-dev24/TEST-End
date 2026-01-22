const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/MyLastDb2').then(() => { console.log('DB Connected') })

const userSchema = new mongoose.Schema({
    username: String,
    email: String,
    password: String,
    image: String,
    posts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post'
    }]
});

module.exports = mongoose.model('User', userSchema);