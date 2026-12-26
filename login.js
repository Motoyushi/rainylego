let form = document.getElementById('loginForm');

form.addEventListener('submit', function(event){
    event.preventDefault(); // Ngăn chặn load lại trang

    let email = document.getElementById('email').value.trim();
    let password = document.getElementById('password').value.trim();

    if(localStorage.getItem('users') === null){
        alert('Không có tài khoản nào, vui lòng đăng ký');
        location.href = './register.html';
    }else{
        const users = JSON.parse(localStorage.getItem('users'));
        const user = users.find(user => user.email === email && user.password === password);
        if(user){
            alert('Đăng nhập thành công');
            location.href = './index.html';
        }else{
            alert('Email hoặc mật khẩu không đúng');
        }       
    }   
})