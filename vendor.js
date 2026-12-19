import {StrKey} from '@stellar/stellar-sdk';import QRCode from 'qrcode';window.validKey=x=>StrKey.isValidEd25519PublicKey(x);window.qr=QRCode.toCanvas
