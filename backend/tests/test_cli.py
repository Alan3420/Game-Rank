from unittest.mock import patch
from app.cli import nueva_clave


def lector(*respuestas):
    cola = list(respuestas)
    return lambda _pregunta: cola.pop(0)


class TestNuevaClave:
    @patch('app.cli.user_repo')
    def test_sin_cuenta(self, mock_repo):
        mock_repo.obtener_id_por_email.return_value = None
        assert nueva_clave("nadie@gmail.com", lector()) == "No hay ninguna cuenta con ese correo en esta base de datos"
        mock_repo.guardar_contrasena.assert_not_called()

    @patch('app.cli.user_repo')
    def test_demasiado_corta(self, mock_repo):
        mock_repo.obtener_id_por_email.return_value = 7
        assert nueva_clave("ada@gmail.com", lector("corta")) == "La contraseña debe tener entre 8 y 50 caracteres"
        mock_repo.guardar_contrasena.assert_not_called()

    @patch('app.cli.user_repo')
    def test_demasiado_larga(self, mock_repo):
        mock_repo.obtener_id_por_email.return_value = 7
        assert nueva_clave("ada@gmail.com", lector("a" * 51)) == "La contraseña debe tener entre 8 y 50 caracteres"
        mock_repo.guardar_contrasena.assert_not_called()

    @patch('app.cli.user_repo')
    def test_no_coinciden(self, mock_repo):
        mock_repo.obtener_id_por_email.return_value = 7
        assert nueva_clave("ada@gmail.com", lector("analitica1", "analitica2")) == "Las dos contraseñas no coinciden"
        mock_repo.guardar_contrasena.assert_not_called()

    @patch('app.cli.user_repo')
    def test_exitoso(self, mock_repo):
        mock_repo.obtener_id_por_email.return_value = 7
        assert nueva_clave(" ada@gmail.com ", lector("analitica1", "analitica1")) == ""
        mock_repo.obtener_id_por_email.assert_called_once_with("ada@gmail.com")
        mock_repo.guardar_contrasena.assert_called_once_with(7, "analitica1")
